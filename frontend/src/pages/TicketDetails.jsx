import React, { useEffect, useId, useRef, useState } from "react";
import { ArrowLeft, Check, Copy, X } from "lucide-react";
import { Wait, Pill, pct, human, useData } from "../ui.jsx";
import { send } from "../api/tickets.js";

const MAX_RESOLUTION = 2500;

export default function TicketDetails({ id }) {
  const path = "/tickets/" + id;
  const { data: t, error, reload } = useData(path);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("open");
  const [resolution, setResolution] = useState("");
  const resolutionRef = useRef(null);
  const formId = useId();

  useEffect(() => {
    if (!t) return;
    setStatus(t.status);
    setResolution(t.resolution || "");
  }, [t?.id, t?.status, t?.resolution]);

  if (!t) return <Wait error={error} reload={reload} />;
  const a = t.analysis;
  const willClearResolution = Boolean(t.resolution) && status !== "resolved";

  async function change(url, body, method = "PATCH") {
    setSaving(true);
    setMsg("");
    try {
      await send(path + url, body, method);
      reload();
      setMsg("Saved");
    } catch (err) {
      setMsg(err.message);
    } finally {
      setSaving(false);
    }
  }

  function update(e) {
    e.preventDefault();
    if (status === "resolved" && !resolution.trim()) {
      resolutionRef.current?.focus();
      setMsg("Document the actual resolution first.");
      return;
    }
    change("", {
      status,
      resolution: status === "resolved" ? resolution.trim() : "",
    });
  }

  function useSuggestion(text) {
    setStatus("resolved");
    setResolution(text.slice(0, MAX_RESOLUTION));
    setMsg("Copied suggestion into draft. Verify and save to resolve.");
    setTimeout(() => resolutionRef.current?.focus(), 0);
  }

  return (
    <>
      <a className="inline-flex gap-2 items-center mb-5" href="#inbox">
        <ArrowLeft size={16} aria-hidden="true" /> Inbox
      </a>
      <div className="workGrid">
        <div className="stack">
          <article className="panel">
            <div className="between">
              <Pill text={t.status} />
              <small>{new Date(t.submitted_at).toLocaleString()}</small>
            </div>
            <h2 className="subject">{t.title}</h2>
            <p className="whitespace-pre-wrap">{t.description}</p>
            <div className="contact">
              {t.customer_name} · {t.customer_email}
              <small>{t.id}</small>
            </div>
          </article>
          {a && (
            <article className="panel">
              <h2>Resolution review</h2>
              {a.fallback && <p className="notice">{a.fallback}</p>}
              {a.recommendations.map((r) => (
                <div key={r.source_id}>
                  <small>
                    {r.source} · {r.source_id} · {pct(r.score)} similarity
                  </small>
                  <p className="evidence">{r.text}</p>
                  <small>
                    Historical example only. Verify before applying.
                  </small>
                  <div className="actions mt-4">
                    {["accepted", "rejected"].map((decision, i) => (
                      <button
                        type="button"
                        className={
                          a.decision === decision ? "primary" : "secondary"
                        }
                        disabled={saving}
                        key={decision}
                        onClick={() => change("/feedback", { decision })}
                      >
                        {i ? (
                          <X size={16} aria-hidden="true" />
                        ) : (
                          <Check size={16} aria-hidden="true" />
                        )}
                        {a.decision === decision
                          ? human(decision)
                          : i
                            ? "Reject"
                            : "Accept"}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="secondary"
                      disabled={saving}
                      onClick={() => useSuggestion(r.text)}
                    >
                      <Copy size={15} aria-hidden="true" />
                      Use in resolution
                    </button>
                  </div>
                </div>
              ))}
            </article>
          )}
          {a && (
            <article className="panel">
              <h2>
                Similar tickets <small>({a.matches.length})</small>
              </h2>
              {!a.matches.length && <small>No close matches were found.</small>}
              {a.matches.map((m) => (
                <details key={m.id}>
                  <summary>
                    {m.title} · {pct(m.score)}
                    {m.weak ? " · Weak match" : ""}
                  </summary>
                  <small>
                    {m.source} · {m.id} · {m.category} · {human(m.status)}
                  </small>
                  <p>{m.resolution || "No recorded resolution."}</p>
                  {m.source === "Local ticket" && (
                    <a href={"#ticket/" + m.id}>Open ticket →</a>
                  )}
                </details>
              ))}
            </article>
          )}
        </div>
        <div className="stack">
          <article className="panel analysis">
            <div className="between">
              <h2>Analysis</h2>
              <Pill text={t.priority} />
            </div>
            {!a ? (
              <button
                type="button"
                className="secondary"
                disabled={saving}
                onClick={() => change("/analyze", {}, "POST")}
              >
                Analyse older ticket
              </button>
            ) : (
              <>
                <p className="excerpt">{a.summary}</p>
                <dl>
                  <dt>Category</dt>
                  <dd>{a.category}</dd>
                  <dt>Priority</dt>
                  <dd>{a.priority}</dd>
                  <dt>Sentiment</dt>
                  <dd>
                    {a.sentiment}
                    {a.mixed ? " · Mixed" : ""}
                  </dd>
                  <dt>Primary team</dt>
                  <dd>{a.team}</dd>
                  {!!a.secondary_teams.length && (
                    <>
                      <dt>Also consider</dt>
                      <dd>{a.secondary_teams.join(", ")}</dd>
                    </>
                  )}
                </dl>
                <p>{a.priority_reason}</p>
                <details>
                  <summary>How this was decided</summary>
                  <p>{a.category_reason}</p>
                  <p>
                    Text model · {a.model_category} ({pct(a.model_probability)}{" "}
                    estimated probability)
                  </p>
                  <p>Tone score · {a.tone_score} on a −1 to +1 scale</p>
                  <small>
                    {a.version} · Classification rules may override the model.
                  </small>
                </details>
              </>
            )}
          </article>
          <form className="panel stack" onSubmit={update}>
            <h2>Update ticket</h2>
            <div className="field">
              <label htmlFor={formId + "-status"}>Status</label>
              <select
                id={formId + "-status"}
                name="status"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setMsg("");
                }}
              >
                <option value="open">Open</option>
                <option value="in_progress">In progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
            <div className="field">
              <div className="between">
                <label htmlFor={formId + "-resolution"}>
                  Actual resolution
                  {status === "resolved" ? " (required)" : ""}
                </label>
                <small className="counter" aria-live="off">
                  {resolution.length} / {MAX_RESOLUTION}
                </small>
              </div>
              <textarea
                ref={resolutionRef}
                id={formId + "-resolution"}
                rows={3}
                name="resolution"
                value={resolution}
                required={status === "resolved"}
                onChange={(e) => {
                  setResolution(e.target.value);
                  setMsg("");
                }}
                maxLength={MAX_RESOLUTION}
                aria-describedby={formId + "-resolution-hint"}
                placeholder={
                  status === "resolved"
                    ? "Document the verified outcome before saving."
                    : "Required to resolve. Saved only for resolved tickets."
                }
              />
              <small id={formId + "-resolution-hint"}>
                Only enter verified outcomes without private details.
              </small>
            </div>
            {willClearResolution && (
              <p className="notice" role="status">
                Saving as {human(status)} will clear the current recorded
                resolution.
              </p>
            )}
            <button type="submit" className="primary" disabled={saving}>
              {saving ? "Saving…" : "Save status"}
            </button>
            {msg && (
              <div
                role={
                  msg === "Saved" || msg.startsWith("Copied")
                    ? "status"
                    : "alert"
                }
                className={msg.startsWith("Copied") ? "notice" : undefined}
              >
                {msg}
              </div>
            )}
          </form>
        </div>
      </div>
    </>
  );
}
