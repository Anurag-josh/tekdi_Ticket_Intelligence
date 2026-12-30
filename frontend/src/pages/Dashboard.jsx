import React, { useState } from "react";
import {
  Inbox,
  CircleCheck,
  AlarmClock,
  Activity,
  Upload,
  ArrowUpRight,
} from "lucide-react";
import { Filters, Wait, human, useData, navigate, replaceParams } from "../ui.jsx";
import { buildHash, query, upload } from "../api/tickets.js";

const FILTER_KEYS = ["q", "category", "priority", "team", "sentiment", "status"];

function pickFilters(params = {}) {
  const out = {};
  for (const key of FILTER_KEYS) {
    if (params[key]) out[key] = params[key];
  }
  return out;
}

function Bars({ title, values, filterKey, filters, variant = "" }) {
  const entries = Object.entries(values).sort((a, b) => b[1] - a[1]);
  const sum = entries.reduce((n, [, v]) => n + v, 0);
  return (
    <article className="panel">
      <h2>{title}</h2>
      {!sum && <p className="muted">No matching tickets.</p>}
      {entries.map(([key, n]) => (
        <a
          className="bar barLink"
          key={key}
          href={buildHash("inbox", { ...filters, [filterKey]: key })}
          title={`View ${human(key)} tickets in Inbox`}
        >
          <div className="between">
            <span>{human(key)}</span>
            <b>{n}</b>
          </div>
          <div className="rail">
            <i
              className={variant + " " + key.toLowerCase()}
              style={{ width: (100 * n) / sum + "%" }}
            />
          </div>
        </a>
      ))}
    </article>
  );
}

function Welcome() {
  const [state, set] = useState("");
  const [error, setError] = useState("");
  async function load() {
    set("Loading sample tickets…");
    setError("");
    try {
      const file = await fetch("/example.csv");
      if (!file.ok) throw Error("Sample file unavailable.");
      const job = await upload(await file.blob());
      navigate("import/" + job.id);
    } catch (e) {
      set("");
      setError(e.message);
    }
  }
  return (
    <div className="welcome panel">
      <span className="eyebrow">Getting started</span>
      <h2>See how the desk handles a ticket</h2>
      <p>
        Load eight fictional examples to explore workload and routing, or start
        with one of your own.
      </p>
      <div className="actions">
        <button
          type="button"
          className="primary"
          onClick={load}
          disabled={state.startsWith("Loading")}
        >
          <Upload size={17} aria-hidden="true" />
          Load sample tickets
        </button>
        <button
          type="button"
          className="secondary"
          onClick={() => navigate("new")}
        >
          Create a ticket
        </button>
      </div>
      {state && <p role="status">{state}</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

export default function Dashboard({ catalog, params }) {
  const filters = pickFilters(params);
  const setFilters = (next) => replaceParams("overview", next);
  const { data: d, error, reload } = useData("/analytics?" + query(filters));
  if (!d) return <Wait error={error} reload={reload} />;
  if (!d.total && !Object.values(filters).some(Boolean)) return <Welcome />;

  const drillCards = [
    {
      name: "Total tickets",
      n: d.total,
      Icon: Inbox,
      href: buildHash("inbox", filters),
    },
    {
      name: "Unresolved",
      n: d.unresolved,
      Icon: AlarmClock,
      sub: [
        d.status.open && {
          label: `${d.status.open} open`,
          href: buildHash("inbox", { ...filters, status: "open" }),
        },
        d.status.in_progress && {
          label: `${d.status.in_progress} in progress`,
          href: buildHash("inbox", { ...filters, status: "in_progress" }),
        },
      ].filter(Boolean),
    },
    {
      name: "Resolved",
      n: d.resolved,
      Icon: CircleCheck,
      href: buildHash("inbox", { ...filters, status: "resolved" }),
    },
    {
      name: "Critical",
      n: d.priority.Critical || 0,
      Icon: Activity,
      href: buildHash("inbox", { ...filters, priority: "Critical" }),
    },
  ];

  return (
    <>
      <Filters catalog={catalog} values={filters} set={setFilters} />
      <section className="stats" aria-label="Ticket summary">
        {drillCards.map(({ name, n, Icon, href, sub }) =>
          href ? (
            <a className="panel statLink" key={name} href={href}>
              <div className="between">
                <span>{name}</span>
                <Icon size={19} aria-hidden="true" />
              </div>
              <div className="between items-end">
                <strong>{n}</strong>
                <ArrowUpRight size={16} className="statArrow" aria-hidden="true" />
              </div>
            </a>
          ) : (
            <article className="panel" key={name}>
              <div className="between">
                <span>{name}</span>
                <Icon size={19} aria-hidden="true" />
              </div>
              <strong>{n}</strong>
              {!!sub?.length && (
                <div className="statSub">
                  {sub.map((item) => (
                    <a key={item.label} href={item.href}>
                      {item.label}
                    </a>
                  ))}
                </div>
              )}
            </article>
          ),
        )}
      </section>
      <div className="duo">
        <Bars
          title="Ticket categories"
          values={d.category}
          filterKey="category"
          filters={filters}
        />
        <Bars
          title="Assigned teams"
          values={d.team}
          filterKey="team"
          filters={filters}
          variant="blue"
        />
        <Bars
          title="Business priority"
          values={d.priority}
          filterKey="priority"
          filters={filters}
        />
        <Bars
          title="Customer sentiment"
          values={d.sentiment}
          filterKey="sentiment"
          filters={filters}
        />
        <Bars
          title="Ticket status"
          values={d.status}
          filterKey="status"
          filters={filters}
        />
        <article className="panel">
          <h2>Frequent issues</h2>
          <small>Grouped by reference case, subject or issue text.</small>
          {!d.frequent.length && <p className="muted">No matching issues.</p>}
          {d.frequent.map(([name, n]) => (
            <a
              className="between issue issueLink"
              key={name}
              href={buildHash("inbox", { ...filters, q: name.slice(0, 160) })}
            >
              <span>{name}</span>
              <b>
                {n > 1 ? "Recurring · " : ""}
                {n}
              </b>
            </a>
          ))}
        </article>
      </div>
    </>
  );
}
