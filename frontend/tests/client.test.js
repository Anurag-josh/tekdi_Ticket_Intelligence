import test from "node:test";
import assert from "node:assert/strict";
import { request } from "../src/api/client.js";

test("client uses the API prefix", async () => {
  const send = async (url) => {
    assert.equal(url, "/api/ready");
    return Response.json({ status: "ready" });
  };
  assert.deepEqual(await request("/ready", {}, send), { status: "ready" });
});

test("invalid submissions display the affected field", async () => {
  const send = async () =>
    Response.json(
      {
        detail: [{ loc: ["body", "customer_email"], msg: "Invalid address" }],
      },
      { status: 422 },
    );
  await assert.rejects(
    request("/tickets", {}, send),
    /customer email — Invalid address/,
  );
});

test("proxy errors are readable", async () => {
  const send = async () => new Response("Bad gateway", { status: 502 });
  await assert.rejects(request("/ready", {}, send), /Service unavailable/);
});
