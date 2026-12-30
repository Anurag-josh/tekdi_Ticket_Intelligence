import { request } from "./client.js";
export const send = (path, body, method = "POST") =>
  request(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
export const createTicket = (data) => send("/tickets", data);
export const deleteAllTickets = (sendFn) =>
  request("/tickets/all", { method: "DELETE" }, sendFn);
export function query(filters) {
  return new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== "" && value != null),
  ).toString();
}
export const upload = (file) =>
  request("/bulk/upload", {
    method: "POST",
    body: file,
    headers: { "Content-Type": "text/csv" },
  });

export function parseHash(hash = "") {
  const clean = hash.startsWith("#") ? hash.slice(1) : hash;
  const [pathPart, queryPart = ""] = clean.split("?");
  const [route = "", id = ""] = pathPart.split("/");
  const params = {};
  for (const [key, value] of new URLSearchParams(queryPart)) {
    if (value) params[key] = value;
  }
  return { route, id, params };
}

export function buildHash(page, params = {}) {
  const qs = query(params);
  return "#" + page + (qs ? "?" + qs : "");
}

export const MAX_CSV_BYTES = 2_000_000;

export function validateCsvFile(file) {
  if (!file) return "Select a CSV file first.";
  const name = (file.name || "").toLowerCase();
  const type = (file.type || "").toLowerCase();
  if (!name.endsWith(".csv") && type !== "text/csv" && type !== "application/vnd.ms-excel") {
    return "Choose a .csv file.";
  }
  if (file.size === 0) return "The selected CSV file is empty.";
  if (file.size > MAX_CSV_BYTES) return "Maximum CSV size is 2 MB.";
  return "";
}
