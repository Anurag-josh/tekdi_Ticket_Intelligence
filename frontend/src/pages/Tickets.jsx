import React, { useState } from "react";
import { query } from "../api/tickets.js";
import { Filters, Pill, Wait, useData } from "../ui.jsx";

export default function Tickets({ catalog }) {
  const [filters, set] = useState({});
  const [offset, move] = useState(0);
  const { data, error, reload } = useData(
    "/tickets?" + query({ ...filters, offset, limit: 10 }),
  );
  return (
    <>
      <Filters
        catalog={catalog}
        values={filters}
        set={(v) => {
          set(v);
          move(0);
        }}
      />
      {!data ? (
        <Wait error={error} reload={reload} />
      ) : (
        <article className="panel">
          <div className="between">
            <h2>
              Tickets <small>({data.total})</small>
            </h2>
            <button onClick={reload}>Refresh</button>
          </div>
          {!data.total && (
            <p>
              No tickets match. <a href="#new">Create a ticket</a>
            </p>
          )}
          {data.items.map((t) => (
            <a className="ticketRow" key={t.id} href={"#ticket/" + t.id}>
              <div>
                <strong>{t.title}</strong>
                <small>
                  {t.category || "Awaiting analysis"} ·{" "}
                  {new Date(t.submitted_at).toLocaleString()}
                </small>
              </div>
              <div className="rowTeam">
                {t.team}
                <small>{t.sentiment}</small>
              </div>
              <Pill text={t.priority} />
              <Pill text={t.status} />
            </a>
          ))}
          {data.total > 10 && (
            <div className="between mt-4">
              <button disabled={!offset} onClick={() => move(offset - 10)}>
                Previous
              </button>
              <small>
                {offset + 1}–{offset + data.items.length} of {data.total}
              </small>
              <button
                disabled={offset + 10 >= data.total}
                onClick={() => move(offset + 10)}
              >
                Next
              </button>
            </div>
          )}
        </article>
      )}
    </>
  );
}
