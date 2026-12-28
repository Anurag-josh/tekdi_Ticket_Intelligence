import { request } from "./client.js";
export const send = (path, body, method = "POST") =>
  request(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
export const createTicket = (data) => send("/tickets", data);
export function query(filters) {
  return new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value),
  ).toString();
}
export const upload = (file) =>
  request("/bulk/upload", {
    method: "POST",
    body: file,
    headers: { "Content-Type": "text/csv" },
  });
