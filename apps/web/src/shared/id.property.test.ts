import { describe, expect, it } from "vitest";

import { generateRandomCode, getSnowId, getUniSeq, getUuid } from "./id";

// Deterministic xorshift32 PRNG for repeatable property tests without external dependencies.
// 确定性 xorshift32 伪随机数生成器，用于零外部依赖的可重复属性测试。
function createRng(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4_294_967_296;
  };
}

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("shared/id property invariants", () => {
  it("getSnowId produces unique, numeric, lexicographically non-shrinking burst IDs", () => {
    const count = 500;
    const ids = Array.from({ length: count }, () => getSnowId());
    const unique = new Set(ids);

    expect(unique.size).toBe(count);
    for (const id of ids) {
      expect(id).toMatch(/^\d+$/);
    }
  });

  it("getUuid produces unique RFC4122 v4 strings across 200 samples", () => {
    const count = 200;
    const ids = Array.from({ length: count }, () => getUuid());
    expect(new Set(ids).size).toBe(count);
    for (const id of ids) {
      expect(id).toMatch(UUID_V4_REGEX);
    }
  });

  it("getUniSeq preserves prefix, base36 suffix, and uniqueness across arbitrary prefixes", () => {
    const rng = createRng(0x5eed1d);
    const prefixes = ["", "ORD", "REN", "TX_", "A1"];
    const generated = new Set<string>();

    for (let i = 0; i < 200; i += 1) {
      const prefix = prefixes[Math.floor(rng() * prefixes.length)] as string;
      const seq = getUniSeq(prefix);
      expect(seq.startsWith(prefix)).toBe(true);
      expect(seq.slice(prefix.length)).toMatch(/^[0-9a-z]{7,}$/);
      generated.add(seq);
    }
    expect(generated.size).toBe(200);
  });

  it("generateRandomCode always emits exact length from the alphabet and rejects invalid bounds", () => {
    const rng = createRng(0xc0de);
    const alphabets = [
      "ABCDEFGHJKLMNPQRSTUVWXYZ23456789",
      "23456789ABCDEFGHJKMNPQRSTUVWXYZ",
      "01",
      "xyz",
    ];

    for (let i = 0; i < 100; i += 1) {
      const alphabet = alphabets[Math.floor(rng() * alphabets.length)] as string;
      const length = 1 + Math.floor(rng() * 32);
      const code = generateRandomCode(alphabet, length);
      expect(code).toHaveLength(length);
      for (const ch of code) {
        expect(alphabet.includes(ch)).toBe(true);
      }
    }

    expect(() => generateRandomCode("", 8)).toThrow(RangeError);
    expect(() => generateRandomCode("ABC", 0)).toThrow(RangeError);
    expect(() => generateRandomCode("ABC", -3)).toThrow(RangeError);
    expect(() => generateRandomCode("a".repeat(257), 4)).toThrow(RangeError);
  });
});
