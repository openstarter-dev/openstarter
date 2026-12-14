import { randomBytes, randomInt } from "node:crypto";
import { SnowflakeIdv1 } from "simple-flakeid";
import { v4 as uuidv4 } from "uuid";

let snowflakeGenerator: SnowflakeIdv1 | undefined;

function getSnowflakeGenerator(): SnowflakeIdv1 {
  snowflakeGenerator ??= new SnowflakeIdv1({ workerId: randomInt(0, 1024) });
  return snowflakeGenerator;
}

const UNI_SEQ_RANDOM_MAX = 36 ** 6;
const BYTE_RANGE = 256;
const RANDOM_CODE_CHUNK_BYTES = 16;

export function generateRandomCode(alphabet: string, length: number): string {
  if (alphabet.length === 0 || alphabet.length > BYTE_RANGE) {
    throw new RangeError("alphabet length must be between 1 and 256");
  }
  if (!Number.isSafeInteger(length) || length <= 0) {
    throw new RangeError("code length must be a positive integer");
  }
  const limit = BYTE_RANGE - (BYTE_RANGE % alphabet.length);
  const out: string[] = [];
  while (out.length < length) {
    for (const byte of randomBytes(RANDOM_CODE_CHUNK_BYTES)) {
      if (out.length >= length) {
        break;
      }
      if (byte < limit) {
        out.push(alphabet.charAt(byte % alphabet.length));
      }
    }
  }
  return out.join("");
}

export function getUuid(): string {
  return uuidv4();
}

export function getSnowId(): string {
  const snowId = getSnowflakeGenerator().NextId();
  const suffix = randomInt(0, 100).toString().padStart(2, "0");
  return `${snowId}${suffix}`;
}

export function getUniSeq(prefix = ""): string {
  const timestamp = Date.now().toString(36);
  const randomPart = randomInt(0, UNI_SEQ_RANDOM_MAX).toString(36).padStart(6, "0");
  return `${prefix}${randomPart}${timestamp}`;
}
