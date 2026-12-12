// Unit tests for image upload MIME allowlist and magic-byte validation.
// 图片上传安全单元测试：验证 SVG 拦截与二进制魔数校验。
import { describe, expect, it } from "vitest";

import { isAllowedImageType, matchesImageMagicBytes } from "./service";

describe("storage image security validation", () => {
  it("rejects image/svg+xml to prevent stored XSS", () => {
    expect(isAllowedImageType("image/svg+xml")).toBe(false);
    expect(isAllowedImageType("image/png")).toBe(true);
    expect(isAllowedImageType("image/webp")).toBe(true);
  });

  it("verifies magic bytes against declared image MIME type", () => {
    const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const jpegHeader = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
    const svgPayload = new TextEncoder().encode("<svg onload=alert(1)></svg>");

    expect(matchesImageMagicBytes(pngHeader, "image/png")).toBe(true);
    expect(matchesImageMagicBytes(jpegHeader, "image/jpeg")).toBe(true);
    expect(matchesImageMagicBytes(svgPayload, "image/png")).toBe(false);
    expect(matchesImageMagicBytes(pngHeader, "image/jpeg")).toBe(false);
  });
});
