import { Buffer } from "node:buffer";
import { respData, respErr } from "@openstarter/shared";
import { logger } from "@openstarter/shared/logger";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import { requireAuth } from "../../middleware/auth";
import { requirePlan } from "../../middleware/plan-gate";
import { rateLimit } from "../../middleware/rate-limit";
import { base64Body, MAX_FILES } from "../../schema/storage";
import { UploadLimitError } from "./errors";
import { resolveUploadLimitKb, type UploadInput, uploadImages } from "./service";

const BAD_REQUEST_STATUS = 400;
const BYTES_PER_KB = 1024;
const DATA_URL_PREFIX = /^data:[^;]+;base64,/;

// Estimate decoded byte size from a base64 string before allocating buffers.
// 在分配 Buffer 前先估算 Base64 解码后的字节大小，避免超大载荷耗尽内存。
function estimateBase64Bytes(raw: string): number {
  const cleaned = raw.replace(DATA_URL_PREFIX, "");
  const padding = cleaned.endsWith("==") ? 2 : cleaned.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((cleaned.length * 3) / 4) - padding);
}

function decodeBase64(input: string): Uint8Array {
  const base64 = input.replace(DATA_URL_PREFIX, "");
  return new Uint8Array(Buffer.from(base64, "base64"));
}

interface MultipartFilePart {
  arrayBuffer: () => Promise<ArrayBuffer>;
  name?: string;
  size?: number;
  type: string;
}

function hasArrayBuffer(value: object): value is MultipartFilePart {
  return typeof (value as { arrayBuffer?: unknown }).arrayBuffer === "function";
}

// Validate file count and per-file size before reading multipart bodies into memory.
// 在将 multipart 文件内容读入 Workers 内存前，先校验文件数量与单文件大小上限。
async function parseMultipart(request: Request, maxKb: number): Promise<UploadInput[]> {
  const maxBytes = maxKb * BYTES_PER_KB;
  const form = await request.formData();
  const parts: MultipartFilePart[] = [];
  for (const entry of form.getAll("files")) {
    if (typeof entry !== "string" && hasArrayBuffer(entry)) {
      parts.push(entry);
    }
  }
  if (parts.length > MAX_FILES) {
    throw new UploadLimitError("size", `too many files (max ${MAX_FILES})`);
  }
  for (const file of parts) {
    if (maxBytes > 0 && typeof file.size === "number" && file.size > maxBytes) {
      throw new UploadLimitError(
        "size",
        `Image size ${Math.ceil(file.size / BYTES_PER_KB)}KB exceeds the ${maxKb}KB limit`,
      );
    }
  }
  return await Promise.all(
    parts.map(async (file) => ({
      body: new Uint8Array(await file.arrayBuffer()),
      contentType: file.type,
      filename: file.name,
    })),
  );
}

// Validate base64 item size before decoding to guard against oversized JSON payloads.
// 在解码 Base64 前校验估算大小，防止超大 JSON 载荷占用过多内存。
async function parseBase64(request: Request, maxKb: number): Promise<UploadInput[]> {
  const maxBytes = maxKb * BYTES_PER_KB;
  const json: unknown = await request.json();
  const parsed = base64Body.safeParse(json);
  if (!parsed.success) {
    throw new Error("invalid base64 payload");
  }
  return parsed.data.files.map((item) => {
    const estimatedBytes = estimateBase64Bytes(item.data);
    if (maxBytes > 0 && estimatedBytes > maxBytes) {
      throw new UploadLimitError(
        "size",
        `Image size ${Math.ceil(estimatedBytes / BYTES_PER_KB)}KB exceeds the ${maxKb}KB limit`,
      );
    }
    return {
      body: decodeBase64(item.data),
      contentType: item.contentType,
      filename: item.filename,
    };
  });
}

export const storageRouter = new Hono().post(
  "/storage/upload-image",
  requireAuth,
  rateLimit({ max: 20, scope: "storage-upload", windowSec: 60 }),
  requirePlan("member"),
  async (c) => {
    const contentType = c.req.header("content-type") ?? "";
    const maxKb = await resolveUploadLimitKb();

    // Early reject based on Content-Length header when clearly above batch ceiling.
    // 若 Content-Length 明显超过整批上限（含 multipart/base64 编码开销），提前拒绝。
    const rawContentLength = Number(c.req.header("content-length") ?? "");
    const maxRequestBytes = maxKb > 0 ? Math.ceil(maxKb * BYTES_PER_KB * MAX_FILES * 1.5) : 0;
    if (
      maxRequestBytes > 0 &&
      Number.isFinite(rawContentLength) &&
      rawContentLength > maxRequestBytes
    ) {
      return c.json(respErr("upload payload exceeds size limit"), BAD_REQUEST_STATUS);
    }

    let inputs: UploadInput[];
    try {
      inputs = contentType.includes("multipart/form-data")
        ? await parseMultipart(c.req.raw, maxKb)
        : await parseBase64(c.req.raw, maxKb);
    } catch (err) {
      if (err instanceof UploadLimitError) {
        return c.json(respErr(err.message), BAD_REQUEST_STATUS);
      }
      logger.warn("[storage] failed to parse upload payload", err);
      return c.json(respErr("invalid upload payload"), BAD_REQUEST_STATUS);
    }

    if (inputs.length === 0) {
      return c.json(respErr("no files provided"), BAD_REQUEST_STATUS);
    }
    if (inputs.length > MAX_FILES) {
      return c.json(respErr(`too many files (max ${MAX_FILES})`), BAD_REQUEST_STATUS);
    }

    try {
      const { results, urls } = await uploadImages(inputs);
      return c.json(respData({ results, urls }));
    } catch (err) {
      if (err instanceof UploadLimitError) {
        throw new HTTPException(BAD_REQUEST_STATUS, {
          cause: err,
          message: err.message,
        });
      }
      throw err;
    }
  },
);
