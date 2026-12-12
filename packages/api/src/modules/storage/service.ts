import { Buffer } from "node:buffer";
import { md5 } from "@openstarter/shared/hash";
import { readPositiveNumberEnv } from "../../lib/env";
import { StorageUploadError, UploadLimitError } from "./errors";
import { getStorage } from "./manager";

const BYTES_PER_KB = 1024;

const DEFAULT_MAX_KB = 2048;

const ALLOWED_IMAGE_TYPES: ReadonlySet<string> = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/heic",
  "image/heif",
]);

const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "image/heic": "heic",
  "image/heif": "heif",
};

const DEFAULT_EXTENSION = "bin";

// Verify binary file signature against declared MIME type to block spoofed uploads.
// 校验二进制魔数与声明的 MIME 类型是否一致，阻止伪造类型上传（含脚本/XSS 载荷）。
function hasBytesAt(body: Uint8Array, offset: number, expected: readonly number[]): boolean {
  if (body.length < offset + expected.length) {
    return false;
  }
  return expected.every((byte, idx) => body[offset + idx] === byte);
}

// Match common raster image magic headers (JPEG, PNG, GIF, WebP, ISO-BMFF AVIF/HEIC/HEIF).
// 匹配常见位图格式魔数头（JPEG、PNG、GIF、WebP 及 ISO-BMFF 容器类 AVIF/HEIC/HEIF）。
export function matchesImageMagicBytes(body: Uint8Array, contentType: string): boolean {
  const mime = contentType.toLowerCase();
  if (mime === "image/jpeg" || mime === "image/jpg") {
    return hasBytesAt(body, 0, [0xff, 0xd8, 0xff]);
  }
  if (mime === "image/png") {
    return hasBytesAt(body, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  }
  if (mime === "image/gif") {
    return (
      hasBytesAt(body, 0, [0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) ||
      hasBytesAt(body, 0, [0x47, 0x49, 0x46, 0x38, 0x39, 0x61])
    );
  }
  if (mime === "image/webp") {
    return (
      hasBytesAt(body, 0, [0x52, 0x49, 0x46, 0x46]) &&
      hasBytesAt(body, 8, [0x57, 0x45, 0x42, 0x50])
    );
  }
  if (mime === "image/avif" || mime === "image/heic" || mime === "image/heif") {
    // ISO-BMFF container starts with 4-byte box size followed by "ftyp".
    // ISO-BMFF 容器前 4 字节为盒长度，第 4-7 字节固定为 "ftyp"。
    return hasBytesAt(body, 4, [0x66, 0x74, 0x79, 0x70]);
  }
  return false;
}

export interface UploadImageParams {
  body: Uint8Array;
  contentType: string;
  maxKb: number;
}

export interface UploadImageResult {
  url: string;
  inline: boolean;
}

export function isAllowedImageType(contentType: string): boolean {
  return ALLOWED_IMAGE_TYPES.has(contentType.toLowerCase());
}

function extForContentType(contentType: string): string {
  return IMAGE_EXTENSIONS[contentType.toLowerCase()] ?? DEFAULT_EXTENSION;
}

function makeObjectKey(body: Uint8Array, contentType: string): string {
  return `${md5(body)}.${extForContentType(contentType)}`;
}

function toBase64(body: Uint8Array): string {
  return Buffer.from(body).toString("base64");
}

export async function uploadImage(params: UploadImageParams): Promise<UploadImageResult> {
  const { body, contentType, maxKb } = params;

  if (!isAllowedImageType(contentType)) {
    throw new UploadLimitError("type", `Image type '${contentType}' is not allowed`);
  }
  if (maxKb > 0 && body.length > maxKb * BYTES_PER_KB) {
    throw new UploadLimitError(
      "size",
      `Image size ${Math.ceil(body.length / BYTES_PER_KB)}KB exceeds the ${maxKb}KB limit`,
    );
  }
  if (!matchesImageMagicBytes(body, contentType)) {
    throw new UploadLimitError(
      "type",
      `Image content does not match declared type '${contentType}'`,
    );
  }

  const storage = await getStorage();
  if (!storage) {
    return { url: `data:${contentType};base64,${toBase64(body)}`, inline: true };
  }

  const result = await storage.uploadFile({
    body,
    key: makeObjectKey(body, contentType),
    contentType,
    disposition: "inline",
  });
  if (!(result.success && result.url)) {
    throw new StorageUploadError(result.error ?? "upload failed", result.provider);
  }
  return { url: result.url, inline: false };
}

export interface UploadInput {
  body: Uint8Array;
  contentType: string;
  filename?: string;
}

export interface UploadBatchResult {
  results: Array<{ filename?: string; inline: boolean; url: string }>;
  urls: string[];
}

export async function resolveUploadLimitKb(): Promise<number> {
  return readPositiveNumberEnv("INLINE_IMAGE_MAX_KB", DEFAULT_MAX_KB);
}

export async function uploadImages(inputs: UploadInput[]): Promise<UploadBatchResult> {
  const maxKb = await resolveUploadLimitKb();
  const uploaded = await Promise.all(
    inputs.map((input) => uploadImage({ body: input.body, contentType: input.contentType, maxKb })),
  );

  return {
    results: uploaded.map((result, index) => ({
      filename: inputs[index]?.filename,
      inline: result.inline,
      url: result.url,
    })),
    urls: uploaded.map((result) => result.url),
  };
}
