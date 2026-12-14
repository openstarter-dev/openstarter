import { describe, expect, it } from "vitest";

import { RespCode, respData, respErr, respOk, respPage } from "./resp";

describe("shared response envelopes", () => {
  it("builds success payload with data", () => {
    expect(respData({ id: "1" })).toEqual({
      code: RespCode.OK,
      data: { id: "1" },
      message: "ok",
    });
  });

  it("builds empty ok response without data key", () => {
    const res = respOk();
    expect(res).toEqual({ code: RespCode.OK, message: "ok" });
    expect("data" in res).toBe(false);
  });

  it("builds error response with -1 code and message", () => {
    expect(respErr("not found")).toEqual({
      code: RespCode.ERROR,
      message: "not found",
    });
  });

  it("builds paginated response with items and total", () => {
    expect(respPage(["a", "b"], 42)).toEqual({
      code: RespCode.OK,
      data: { items: ["a", "b"], total: 42 },
      message: "ok",
    });
  });
});
