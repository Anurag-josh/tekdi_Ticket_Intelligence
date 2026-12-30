import React, { useId, useState } from "react";
import { createTicket } from "../../api/tickets.js";

const MAX_TITLE = 160;
const MAX_DESC = 5000;

export default function TicketForm({ onSaved }) {
  const baseId = useId();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    if (!form.reportValidity()) {
      form.querySelector(":invalid")?.focus();
      return;
    }
    const fields = Object.fromEntries(new FormData(form));
    setSaving(true);
    setError("");
    try {
      const ticket = await createTicket(fields);
      onSaved(ticket);
    } catch (failure) {
      setError(failure.message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-5">
      <div className="field">
        <div className="between">
          <label htmlFor={baseId + "-title"}>Subject</label>
          <small className="counter" aria-live="off">
            {title.length} / {MAX_TITLE}
          </small>
        </div>
        <input
          id={baseId + "-title"}
          name="title"
          required
          maxLength={MAX_TITLE}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What went wrong?"
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="field">
          <label htmlFor={baseId + "-name"}>Customer name</label>
          <input
            id={baseId + "-name"}
            name="customer_name"
            required
            maxLength={100}
            autoComplete="name"
            placeholder="Demo User"
          />
        </div>
        <div className="field">
          <label htmlFor={baseId + "-email"}>Customer email</label>
          <input
            id={baseId + "-email"}
            name="customer_email"
            required
            type="email"
            maxLength={254}
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-describedby={baseId + "-email-hint"}
            placeholder="demo@example.com"
          />
          <small id={baseId + "-email-hint"}>Format: demo@example.com</small>
        </div>
      </div>
      <div className="field">
        <div className="between">
          <label htmlFor={baseId + "-desc"}>Description</label>
          <small className="counter" aria-live="off">
            {description.length} / {MAX_DESC}
          </small>
        </div>
        <textarea
          id={baseId + "-desc"}
          name="description"
          rows={6}
          required
          maxLength={MAX_DESC}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe the issue, who is affected and what you have tried."
        />
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <small>Use fictional customer details only.</small>
        <button type="submit" className="primary" disabled={saving}>
          {saving ? "Saving…" : "Create ticket"}
        </button>
      </div>
    </form>
  );
}
