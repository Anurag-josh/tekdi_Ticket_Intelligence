import React, { useState, useEffect } from "react";
import { FileUp, Download } from "lucide-react";
import { request, base } from "../api/client.js";
import { send, upload } from "../api/tickets.js";
import { navigate, Wait, useData, Pill } from "../ui.jsx";

export function Import({ id }) {
  const [error, setError] = useState("");
  const [pending, busy] = useState(false);
  const [job, set] = useState(null);
  useEffect(() => {
    if (!id) return;
    let active = true;
    let timer;
    async function poll() {
      try {
        const data = await request("/bulk/" + id + "/status");
        if (!active) return;
        set(data);
        if (!["complete", "failed"].includes(data.state))
          timer = setTimeout(poll, 750);
      } catch (e) {
        if (active) setError(e.message);
      }
    }
    poll();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [id]);
  async function process(e) {
    e.preventDefault();
    busy(true);
    setError("");
    try {
      const data = await upload(e.target.elements.csv.files[0]);
      navigate("import/" + data.id);
    } catch (err) {
      setError(err.message);
    } finally {
      busy(false);
    }
  }
  return (
    <div className="duo">
      <form className="panel stack" onSubmit={process}>
        <h2>Upload a CSV file</h2>
        <p>
          Use UTF-8 with one ticket per row. The limit is 500 tickets or 2 MB
          per file.
        </p>
        <div className="upload">
          <FileUp size={32} />
          <input
            aria-label="CSV file"
            name="csv"
            type="file"
            accept=".csv,text/csv"
            required
          />
        </div>
        <small>Required columns</small>
        <code>title,description,customer_name,customer_email</code>
        <p className="muted">
          An optional external_id must be unique across imports. Otherwise exact
          ticket content and contact fields identify repeats.
        </p>
        <div className="actions">
          <button disabled={pending} className="primary">
            Process CSV
          </button>
          <a href="/example.csv" download>
            Sample CSV
          </a>
        </div>
        {error && <p role="alert">{error}</p>}
      </form>
      <article className="panel stack">
        <h2>Import results</h2>
        {!job ? (
          <p>
            {id ? "Checking job…" : "Results will appear here after upload."}
          </p>
        ) : (
          <>
            <div className="between">
              <Pill text={job.state} />
              <span>
                {job.processed} / {job.total}
              </span>
            </div>
            <progress value={job.processed} max={job.total} />
            <dl>
              <dt>Created</dt>
              <dd>{job.created}</dd>
              <dt>Duplicates</dt>
              <dd>{job.duplicate}</dd>
              <dt>Invalid</dt>
              <dd>{job.invalid}</dd>
            </dl>
            {job.errors.map((e) => (
              <p key={e.line}>
                Line {e.line} · {e.error}
              </p>
            ))}
            {job.state === "complete" && (
              <>
                <a
                  className="secondary"
                  href={base + "/bulk/" + id + "/download"}
                  download
                >
                  <Download size={18} /> Download results
                </a>
                <a href="#inbox">Review inbox →</a>
              </>
            )}
            {job.state === "failed" && (
              <p role="alert">
                The job stopped. Re-upload the file to retry. Saved tickets are
                skipped.
              </p>
            )}
          </>
        )}
      </article>
    </div>
  );
}

export function Library() {
  const { data, error, reload } = useData("/history");
  const [q, set] = useState("");
  if (!data) return <Wait error={error} reload={reload} />;
  const matches = data.filter((row) =>
    [row.title, row.category, row.id, row.description]
      .join(" ")
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  return (
    <article className="panel">
      <h2>Reference cases</h2>
      <p>
        These fictional cases illustrate how past outcomes can inform a review.
        Open cases can match, but cannot supply a resolution.
      </p>
      <input
        type="search"
        aria-label="Search reference cases"
        placeholder="Search by case ID, category or issue"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      {matches.map((row) => (
        <details key={row.id}>
          <summary>
            {row.id} · {row.title}
          </summary>
          <small>
            {row.category} · {row.status}
          </small>
          <p>{row.description}</p>
          <p className="evidence">
            {row.resolution || "Open case without a resolution."}
          </p>
        </details>
      ))}
      {!matches.length && <p>No matching cases.</p>}
    </article>
  );
}

export function Categories({ catalog, reload }) {
  const [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    try {
      await send("/categories", {
        ...data,
        keywords: data.keywords.split(","),
      });
      form.reset();
      setError("");
      reload();
    } catch (e) {
      setError(e.message);
    }
  }
  return (
    <div className="duo">
      <form className="stack panel" onSubmit={submit}>
        <h2>Add a category</h2>
        <p>
          A matching phrase overrides the category and team for future
          submissions. Priority stays independent.
        </p>
        <label>
          Name
          <input
            name="name"
            required
            minLength={2}
            maxLength={90}
            placeholder="Course access"
          />
        </label>
        <label>
          Matching phrases
          <input
            name="keywords"
            required
            placeholder="course enrolment, class invitation"
          />
        </label>
        <label>
          Assigned team
          <select name="team" required>
            {catalog?.teams.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <small>
          Use specific phrases. If multiple rules match, the first category by
          name wins.
        </small>
        <button className="primary" disabled={!catalog}>
          Add category
        </button>
        {error && <p role="alert">{error}</p>}
      </form>
      <div className="stack">
        <article className="panel">
          <h2>Custom categories</h2>
          {!catalog?.custom.length && <small>No custom categories yet.</small>}
          {catalog?.custom.map((c) => (
            <div className="issue" key={c.name}>
              <strong>{c.name}</strong>
              <small>
                {c.team} · {c.keywords.join(", ")}
              </small>
            </div>
          ))}
        </article>
        <article className="panel">
          <h2>Built-in categories</h2>
          {catalog?.categories.map((c) => (
            <div key={c} className="issue">
              {c}
            </div>
          ))}
        </article>
      </div>
    </div>
  );
}
