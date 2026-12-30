import React, { useId, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { deleteAllTickets, query } from "../api/tickets.js";
import { Filters, Pill, Wait, navigate, replaceParams, useData } from "../ui.jsx";

const FILTER_KEYS = ["q", "category", "priority", "team", "sentiment", "status"];

function pickFilters(params = {}) {
  const out = {};
  for (const key of FILTER_KEYS) {
    if (params[key]) out[key] = params[key];
  }
  return out;
}

export default function Tickets({ catalog, params }) {
  const filters = pickFilters(params);
  const offset = Math.max(0, Number(params?.offset) || 0);
  const { data, error, reload } = useData(
    "/tickets?" + query({ ...filters, offset, limit: 10 }),
  );
  const dialogRef = useRef(null);
  const confirmTitleId = useId();
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });

  async function confirmDeleteAll() {
    if (deleting) return;
    setDeleting(true);
    setNotice({ type: "", text: "" });
    try {
      const res = await deleteAllTickets();
      dialogRef.current?.close();
      replaceParams("inbox", {});
      reload();
      setNotice({
        type: "status",
        text: `Deleted ${res.deleted} ticket${res.deleted === 1 ? "" : "s"}.`,
      });
    } catch (err) {
      dialogRef.current?.close();
      setNotice({ type: "alert", text: err.message });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <Filters
        catalog={catalog}
        values={filters}
        set={(v) => replaceParams("inbox", v)}
      />
      {notice.text && (
        <p
          role={notice.type === "alert" ? "alert" : "status"}
          className={notice.type === "alert" ? "mb-4" : "notice mb-4"}
        >
          {notice.text}
        </p>
      )}
      {!data ? (
        <Wait error={error} reload={reload} />
      ) : (
        <article className="panel">
          <div className="between">
            <h2>
              Tickets <small>({data.total})</small>
            </h2>
            <div className="actions">
              <button
                type="button"
                className="secondary"
                onClick={reload}
                disabled={deleting}
              >
                Refresh
              </button>
              <button
                type="button"
                className="dangerBtn"
                disabled={!data.total || deleting}
                onClick={() => dialogRef.current?.showModal()}
              >
                <Trash2 size={16} aria-hidden="true" />
                Delete all
              </button>
            </div>
          </div>
          {!data.total && (
            <p>
              No tickets match.{" "}
              {Object.values(filters).some(Boolean) ? (
                <button
                  type="button"
                  onClick={() => replaceParams("inbox", {})}
                >
                  Clear filters
                </button>
              ) : (
                <a href="#new">Create a ticket</a>
              )}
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
              <button
                type="button"
                disabled={!offset}
                onClick={() =>
                  navigate("inbox", {
                    ...filters,
                    offset: Math.max(0, offset - 10) || "",
                  })
                }
              >
                Previous
              </button>
              <small>
                {offset + 1}–{offset + data.items.length} of {data.total}
              </small>
              <button
                type="button"
                disabled={offset + 10 >= data.total}
                onClick={() =>
                  navigate("inbox", { ...filters, offset: offset + 10 })
                }
              >
                Next
              </button>
            </div>
          )}
        </article>
      )}
      <dialog
        ref={dialogRef}
        className="confirmDialog"
        aria-labelledby={confirmTitleId}
        {...{ closedby: "any" }}
      >
        <h1 id={confirmTitleId}>Delete all tickets?</h1>
        <p>
          This permanently removes every ticket and analysis in your local
          workspace (including any filtered-out tickets). Custom categories will
          be kept.
        </p>
        <div className="actions justify-end mt-4">
          <button
            type="button"
            className="secondary"
            autoFocus
            disabled={deleting}
            onClick={() => dialogRef.current?.close()}
          >
            Cancel
          </button>
          <button
            type="button"
            className="dangerSolid"
            disabled={deleting}
            onClick={confirmDeleteAll}
          >
            <Trash2 size={16} aria-hidden="true" />
            {deleting ? "Deleting…" : "Delete all tickets"}
          </button>
        </div>
      </dialog>
    </>
  );
}
