export const RespCode = {
  OK: 0,
  ERROR: -1,
} as const;

export type RespCode = (typeof RespCode)[keyof typeof RespCode];

export type ApiResponse<TData = unknown> = {
  code: number;
  message: string;
  data?: TData;
};

export type PageData<TItem> = {
  items: TItem[];
  total: number;
};

export function respData<TData>(data: TData): ApiResponse<TData> {
  return { code: RespCode.OK, message: "ok", data };
}

export function respOk(): ApiResponse {
  return { code: RespCode.OK, message: "ok" };
}

export function respErr(message: string): ApiResponse {
  return { code: RespCode.ERROR, message };
}

export function respPage<TItem>(items: TItem[], total: number): ApiResponse<PageData<TItem>> {
  return { code: RespCode.OK, message: "ok", data: { items, total } };
}
