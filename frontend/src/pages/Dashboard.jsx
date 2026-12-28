import React, { useState } from "react";
import { Inbox, CircleCheck, AlarmClock, Activity, Upload } from "lucide-react";
import { Filters, Wait, human, useData, navigate } from "../ui.jsx";
import { query, upload } from "../api/tickets.js";

function Bars({ title, values, variant = "" }) {
  const entries = Object.entries(values).sort((a, b) => b[1] - a[1]);
  const sum = entries.reduce((n, [, v]) => n + v, 0);
  return (
    <article className="panel">
      <h2>{title}</h2>
      {!sum && <p className="muted">No matching tickets.</p>}
      {entries.map(([key, n]) => (
        <div className="bar" key={key}>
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
        </div>
      ))}
    </article>
  );
}

function Welcome({ reload }) {
  const [state, set] = useState("");
  async function load() {
    set("Loading sample tickets…");
    try {
      const file = await fetch("/example.csv");
      if (!file.ok) throw Error("Sample file unavailable.");
      const job = await upload(await file.blob());
      navigate("import/" + job.id);
    } catch (e) {
      set(e.message);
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
          className="primary"
          onClick={load}
          disabled={state.startsWith("Loading")}
        >
          <Upload size={17} />
          Load sample tickets
        </button>
        <button className="secondary" onClick={() => navigate("new")}>
          Create a ticket
        </button>
      </div>
      {state && <p>{state}</p>}
    </div>
  );
}

export default function Dashboard({ catalog }) {
  const [filters, set] = useState({});
  const { data: d, error, reload } = useData("/analytics?" + query(filters));
  if (!d) return <Wait error={error} reload={reload} />;
  if (!d.total && !Object.values(filters).some(Boolean))
    return <Welcome reload={reload} />;
  const cards = [
    ["Total tickets", d.total, Inbox],
    ["Unresolved", d.unresolved, AlarmClock],
    ["Resolved", d.resolved, CircleCheck],
    ["Critical", d.priority.Critical || 0, Activity],
  ];
  return (
    <>
      <Filters catalog={catalog} values={filters} set={set} />
      <section className="stats">
        {cards.map(([name, n, Icon]) => (
          <article className="panel" key={name}>
            <div className="between">
              <span>{name}</span>
              <Icon size={19} />
            </div>
            <strong>{n}</strong>
          </article>
        ))}
      </section>
      <div className="duo">
        <Bars title="Ticket categories" values={d.category} />
        <Bars title="Assigned teams" values={d.team} variant="blue" />
        <Bars title="Business priority" values={d.priority} />
        <Bars title="Customer sentiment" values={d.sentiment} />
        <Bars title="Ticket status" values={d.status} />
        <article className="panel">
          <h2>Frequent issues</h2>
          <small>Grouped by reference case, subject or issue text.</small>
          {d.frequent.map(([name, n]) => (
            <div className="between issue" key={name}>
              <span>{name}</span>
              <b>
                {n > 1 ? "Recurring · " : ""}
                {n}
              </b>
            </div>
          ))}
        </article>
      </div>
    </>
  );
}
