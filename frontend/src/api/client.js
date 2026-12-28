export const base = (import.meta.env?.VITE_API_BASE_URL || "/api").replace(
  /\/$/,
  "",
);

export async function request(path, options = {}, send = fetch) {
  let response;
  try {
    response = await send(base + path, options);
  } catch {
    throw new Error("Cannot reach the API. Check that FastAPI is running.");
  }
  const data = await response.json().catch(() => null);
  if (response.ok && data !== null) return data;
  if (Array.isArray(data?.detail)) {
    const errors = data.detail.map(
      ({ loc, msg }) => String(loc.at(-1)).replaceAll("_", " ") + " — " + msg,
    );
    throw new Error(errors.join(". "));
  }
  throw new Error(
    data?.detail || "Service unavailable. Check FastAPI and the database.",
  );
}
