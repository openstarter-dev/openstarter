import { sqliteTable, text } from "drizzle-orm/sqlite-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";

import { isKnownRole, toPermissionRequest } from "@/shared/rbac";
import type { Database } from "../db/server";
import { createSqliteTestDb, disposeSqliteTestDb } from "../db/testing";
import { resolveIdentity } from "../middleware/rate-limit";
import { matchesImageMagicBytes } from "../modules/storage/service";
import { sanitizeAttachments } from "../modules/support/tickets/service";
import { containsLike, escapeLikePattern } from "./sql";

const testItems = sqliteTable("test_items", {
  id: text("id").primaryKey(),
  label: text("label").notNull(),
});

describe("api security and boundary property invariants", () => {
  let database: Database;

  beforeAll(async () => {
    database = await createSqliteTestDb();
    await database.run(
      sql.raw("create table test_items (id text primary key, label text not null)"),
    );
  });

  afterAll(async () => {
    await disposeSqliteTestDb(database);
  });

  beforeEach(async () => {
    await database.run(sql.raw("delete from test_items"));
  });

  it("escapeLikePattern + containsLike matches wildcard-heavy literals strictly without wildcard expansion", async () => {
    const samples = [
      "100% legit",
      "user_name_1",
      "path\\to\\file",
      "%_\\all-wild",
      "plain-alpha",
      "O'Brien's \"quote\"",
    ];

    for (let idx = 0; idx < samples.length; idx += 1) {
      await database.insert(testItems).values({ id: `row-${idx}`, label: samples[idx]! });
    }

    // Searching for "%" or "_" must only match rows actually containing those literal characters.
    // 搜索 "%" 或 "_" 时，仅能命中实际包含这些字面字符的行，不能退化为通配符全表匹配。
    const pctRows = await database
      .select()
      .from(testItems)
      .where(containsLike(testItems.label, "%"));
    expect(pctRows.map((r) => r.label).sort()).toEqual(["%_\\all-wild", "100% legit"]);

    const underRows = await database
      .select()
      .from(testItems)
      .where(containsLike(testItems.label, "_"));
    expect(underRows.map((r) => r.label).sort()).toEqual(["%_\\all-wild", "user_name_1"]);

    expect(escapeLikePattern("a%b_c\\d")).toBe("a\\%b\\_c\\\\d");
  });

  it("sanitizeAttachments accepts safe relative/http(s) URLs and rejects protocol-relative or XSS schemes", () => {
    expect(sanitizeAttachments(undefined)).toEqual([]);
    expect(sanitizeAttachments(null)).toEqual([]);
    expect(sanitizeAttachments(["/uploads/a.png", "https://cdn.example.com/b.jpg"])).toEqual([
      "/uploads/a.png",
      "https://cdn.example.com/b.jpg",
    ]);

    const unsafeInputs = [
      ["//evil.com/payload.png"],
      ["/\\evil.com/payload.png"],
      ["javascript:alert(1)"],
      ["data:text/html,<script>alert(1)</script>"],
      ["https:///missing-host"],
      [""],
      Array.from({ length: 10 }, (_, i) => `/uploads/${i}.png`),
      ["https://example.com/" + "a".repeat(2050)],
    ];
    for (const bad of unsafeInputs) {
      expect(sanitizeAttachments(bad)).toBeNull();
    }
  });

  it("matchesImageMagicBytes validates real magic signatures and rejects spoofed or truncated payloads", () => {
    const validPayloads: Array<[string, number[]]> = [
      ["image/jpeg", [0xff, 0xd8, 0xff, 0xe0]],
      ["image/png", [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
      ["image/gif", [0x47, 0x49, 0x46, 0x38, 0x39, 0x61]],
      ["image/webp", [0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]],
      ["image/avif", [0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70]],
    ];

    const htmlSpoof = new TextEncoder().encode("<html><script>alert(1)</script></html>");
    for (const [mime, bytes] of validPayloads) {
      expect(matchesImageMagicBytes(new Uint8Array(bytes), mime)).toBe(true);
      expect(matchesImageMagicBytes(htmlSpoof, mime)).toBe(false);
      expect(matchesImageMagicBytes(new Uint8Array(bytes.slice(0, 2)), mime)).toBe(false);
    }
  });

  it("resolveIdentity ignores spoofed proxy headers when userId and cf-connecting-ip are absent in production", () => {
    const origEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      const spoofed = new Headers({
        "x-forwarded-for": "1.2.3.4",
        "x-real-ip": "5.6.7.8",
      });
      expect(resolveIdentity(undefined, spoofed)).toBeUndefined();
      expect(resolveIdentity(undefined, new Headers({ "cf-connecting-ip": "203.0.113.1" }))).toBe(
        "ip:203.0.113.1",
      );
      expect(resolveIdentity("user-1", spoofed)).toBe("u:user-1");
    } finally {
      process.env.NODE_ENV = origEnv;
    }
  });

  it("isKnownRole and toPermissionRequest resist prototype-pollution keys", () => {
    for (const key of ["__proto__", "constructor", "toString", "valueOf", ""]) {
      expect(isKnownRole(key)).toBe(false);
    }
    expect(isKnownRole("admin")).toBe(true);
    expect(isKnownRole("user")).toBe(true);

    expect(toPermissionRequest("post.create")).toEqual({ post: ["create"] });
    expect(toPermissionRequest("malformed")).toEqual({ malformed: [] });
    expect(toPermissionRequest(".leading")).toEqual({ ".leading": [] });
    expect(toPermissionRequest("trailing.")).toEqual({ "trailing.": [] });
  });
});
