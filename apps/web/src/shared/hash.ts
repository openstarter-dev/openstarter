import { createHash } from "node:crypto";

/**
 * 计算输入的 MD5 十六进制摘要（对齐 ShipAny `lib/hash.ts`）。
 */
export function md5(input: string | Uint8Array): string {
  return createHash("md5").update(input).digest("hex");
}
