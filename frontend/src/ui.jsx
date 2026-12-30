import React, { useEffect, useId, useState } from "react";
import { request } from "./api/client.js";
import { buildHash } from "./api/tickets.js";
import { Search } from "lucide-react";

export const pct = (value) => (100 * value).toFixed(1) + "%";
export const human = (s) => s?.replaceAll("_", " ") || "Pending";
export const navigate = (page, params = {}) => {
  window.location.hash = buildHash(page, params);
  window.scrollTo(0, 0);
};
export const replaceParams = (page, params = {}) => {
  const next = buildHash(page, params);
  window.history.replaceState(null, "", next);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
};

export function useData(path) {
  const [state, set] = useState({ data: null, error: "" });
  const [tick, refresh] = useState(0);
  useEffect(() => {
    let active = true;
    const run = setTimeout(() => {
      request(path)
        .then((data) => {
          if (active) set({ data, error: "" });
        })
        .catch((err) => {
          if (active) set({ data: null, error: err.message });
        });
    }, 120);
    return () => {
      active = false;
      clearTimeout(run);
    };
  }, [path, tick]);
  return { ...state, reload: () => refresh((x) => x + 1) };
}

export function Wait({ error, reload }) {
  return error ? (
    <div role="alert">
      {error}{" "}
      <button type="button" onClick={reload}>
        Try again
      </button>
    </div>
  ) : (
    <p role="status">Loading workspace…</p>
  );
}

export function Pill({ text }) {
  return (
    <span className={"pill " + (text || "").toLowerCase()}>{human(text)}</span>
  );
}

export function Filters({ values, set, catalog }) {
  const searchId = useId();
  const fields = {
    priority: ["Critical", "High", "Medium", "Low", "Clarify"],
    category: [
      ...(catalog?.categories || []),
      ...(catalog?.custom || []).map((c) => c.name),
    ],
    team: catalog?.teams || [],
    sentiment: ["Positive", "Neutral", "Negative"],
    status: ["open", "in_progress", "resolved"],
  };
  return (
    <search className="filters" aria-label="Filter tickets">
      <div className="search">
        <Search size={17} aria-hidden="true" />
        <label htmlFor={searchId} className="visually-hidden">
          Search tickets
        </label>
        <input
          id={searchId}
          type="search"
          placeholder="Search tickets"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          value={values.q || ""}
          onChange={(e) => set({ ...values, q: e.target.value })}
        />
      </div>
      {Object.entries(fields).map(([key, options]) => (
        <select
          key={key}
          aria-label={key[0].toUpperCase() + key.slice(1)}
          value={values[key] || ""}
          onChange={(e) => set({ ...values, [key]: e.target.value })}
        >
          <option value="">{key[0].toUpperCase() + key.slice(1)}</option>
          {options.map((o) => (
            <option key={o} value={o}>
              {human(o)}
            </option>
          ))}
        </select>
      ))}
      {Object.values(values).some(Boolean) && (
        <button type="button" onClick={() => set({})}>
          Clear
        </button>
      )}
    </search>
  );
}
