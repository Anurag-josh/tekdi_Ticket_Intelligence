import React, { useState } from "react";
import { createTicket } from "../../api/tickets.js";

export default function TicketForm({ onSaved }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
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
      <label>
        Subject
        <input
          name="title"
          required
          maxLength={160}
          placeholder="What went wrong?"
        />
      </label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label>
          Customer name
          <input
            name="customer_name"
            required
            maxLength={100}
            placeholder="Demo User"
          />
        </label>
        <label>
          Customer email
          <input
            name="customer_email"
            required
            type="email"
            maxLength={254}
            placeholder="demo@example.com"
          />
        </label>
      </div>
      <label>
        Description
        <textarea
          name="description"
          rows={6}
          required
          maxLength={5000}
          placeholder="Describe the issue, who is affected and what you have tried."
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <small>Use fictional customer details only.</small>
        <button className="primary" disabled={saving}>
          {saving ? "Saving…" : "Create ticket"}
        </button>
      </div>
    </form>
  );
}
