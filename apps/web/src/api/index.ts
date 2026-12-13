import "@tanstack/react-start/server-only";

import { createAuth } from "./modules/auth/server";
import { respErr } from "@/shared";
import { logger } from "@/shared/logger";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { requestId } from "hono/request-id";
import { secureHeaders } from "hono/secure-headers";

import { authRateLimit } from "./middleware/auth-rate-limit";
import { adminRouter } from "./modules/admin/router";
import { referralRouter } from "./modules/referral";
import { billingRouter } from "./modules/billing/router";
import { contentRouter } from "./modules/content/router";
import { demoRouter } from "./modules/demo/router";
import { mcpRouter } from "./modules/mcp";
import { statusRouter } from "./modules/status/router";
import { storageRouter } from "./modules/storage/router";
import { supportRouter } from "./modules/support/router";
import { userRouter } from "./modules/user/router";

const app = new Hono();

app.onError((err, c) => {
  if (err instanceof HTTPException) {
    logger.warn(`[api] handled exception (${err.status})`, err.message);
    return c.json(respErr(err.message), err.status);
  }
  logger.error("[api] unhandled error", err);
  return c.json(respErr("Internal Server Error"), 500);
});

app.notFound((c) => c.json(respErr("not found"), 404));

const api = app.basePath("/api");

api.use("*", requestId());
api.use("*", secureHeaders({ crossOriginOpenerPolicy: false, crossOriginResourcePolicy: false }));

api.use("/auth/*", authRateLimit);
api.on(["POST", "GET"], "/auth/*", (c) => createAuth().handler(c.req.raw));

const routes = api
  .route("/", statusRouter)
  .route("/", userRouter)
  .route("/", demoRouter)
  .route("/", billingRouter)
  .route("/", storageRouter)
  .route("/", supportRouter)
  .route("/", contentRouter)
  .route("/", referralRouter)
  .route("/mcp", mcpRouter)
  .route("/admin", adminRouter);

export { api as app };
export type AppType = typeof routes;
