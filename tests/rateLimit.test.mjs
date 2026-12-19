import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import express from "express";
import {
  apiLimiter,
  loginLimiter,
  forgotPasswordLimiter,
  resetPasswordLimiter,
} from "../src/middlewares/rateLimit.ts";

test("API and route limits work together and return retry information", async (t) => {
  const app = express();
  app.use("/api/v3", apiLimiter);
  app.post("/api/v3/login", loginLimiter, (req, res) => {
    res.sendStatus(req.query.valid ? 200 : 401);
  });
  app.post("/api/v3/forgot", forgotPasswordLimiter, (_, res) => res.sendStatus(200));
  app.post("/api/v3/reset", resetPasswordLimiter, (_, res) => res.sendStatus(200));
  app.post("/api/v3/other", (_, res) => res.sendStatus(200));

  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}/api/v3`;
  let requests = 0;
  async function post(path, status) {
    requests++;
    const response = await fetch(base + path, { method: "POST" });
    const body = await response.text();
    assert.equal(response.status, status, body);
    if (status === 429) {
      assert.ok(Number(response.headers.get("Retry-After")) > 0);
      assert.ok(response.headers.has("RateLimit-Policy"));
      assert.equal(JSON.parse(body).success, false);
    }
    return body;
  }

  await post("/login?valid=1", 200);
  for (let i = 0; i < 10; i++) await post("/login", 401);
  assert.match(await post("/login", 429), /failed login attempts/);
  for (let i = 0; i < 5; i++) await post("/forgot", 200);
  await post("/forgot", 429);
  await post("/reset", 200);
  while (requests < 300) await post("/other", 200);
  await post("/other", 429);
});
