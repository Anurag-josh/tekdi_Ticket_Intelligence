import test from "node:test";
import assert from "node:assert/strict";
import { request } from "../src/api/client.js";
import {
  buildHash,
  deleteAllTickets,
  MAX_CSV_BYTES,
  parseHash,
  validateCsvFile,
} from "../src/api/tickets.js";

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

test("hash route helpers round-trip filters and IDs", () => {
  const built = buildHash("inbox", {
    priority: "Critical",
    status: "open",
    q: "",
  });
  assert.equal(built, "#inbox?priority=Critical&status=open");
  assert.deepEqual(parseHash(built), {
    route: "inbox",
    id: "",
    params: { priority: "Critical", status: "open" },
  });
  assert.deepEqual(parseHash("#ticket/abc-123"), {
    route: "ticket",
    id: "abc-123",
    params: {},
  });
});

test("CSV file validator checks extension, emptiness and 2 MB cap", () => {
  assert.match(validateCsvFile(null), /Select a CSV/);
  assert.match(
    validateCsvFile({ name: "notes.txt", type: "text/plain", size: 100 }),
    /\.csv/,
  );
  assert.match(
    validateCsvFile({ name: "empty.csv", type: "text/csv", size: 0 }),
    /empty/,
  );
  assert.match(
    validateCsvFile({
      name: "huge.csv",
      type: "text/csv",
      size: MAX_CSV_BYTES + 1,
    }),
    /2 MB/,
  );
  assert.equal(
    validateCsvFile({ name: "tickets.csv", type: "text/csv", size: 512 }),
    "",
  );
});

test("deleteAllTickets calls DELETE /api/tickets/all", async () => {
  const send = async (url, options) => {
    assert.equal(url, "/api/tickets/all");
    assert.equal(options.method, "DELETE");
    return Response.json({ deleted: 4 });
  };
  assert.deepEqual(await deleteAllTickets(send), { deleted: 4 });
});
