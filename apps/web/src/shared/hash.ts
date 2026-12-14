import { createHash } from "node:crypto";

export function md5(input: string | Uint8Array): string {
  return createHash("md5").update(input).digest("hex");
}
