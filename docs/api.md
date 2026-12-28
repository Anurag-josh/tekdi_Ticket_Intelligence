# HTTP API guide

The default development base is http://127.0.0.1:8000/api. Fields are JSON except for CSV import and download. The schema snapshot is openapi.json. Open /api/docs while running to explore the interface. IDs are UUIDs unless prefixed H for a synthetic reference.

| Method | Path | Request and response |
|---|---|---|
| GET | /health | 200 with status ok |
| GET | /ready | 200 with status ready, or 503 if application tables are unavailable |
| POST | /tickets | Four fields in JSON. Returns 201 with ticket and analysis |
| GET | /tickets | 200 with items, total, limit and offset |
| GET | /tickets/{id} | 200 with original fields, status, analysis, recommendations and source IDs |
| PATCH | /tickets/{id} | Send status and optional resolution. Returns 200 updated detail |
| POST | /tickets/{id}/analyze | Analyse an earlier unanalysed ticket. Already analysed rows keep their snapshot |
| GET | /tickets/{id}/analysis | 200 with the stored model and rule evidence |
| GET | /tickets/{id}/similar | 200 with ranked historical matches |
| GET | /tickets/{id}/recommendations | 200 with suggestions, decision and fallback |
| PATCH | /tickets/{id}/feedback | Send decision accepted or rejected. Returns ticket detail |
| GET | /categories | Built-in labels, teams and custom mappings |
| POST | /categories | 201 with extended catalogue. Name and phrases must be new |
| GET | /history | 22 reference cases and their outcomes, if available |
| GET | /analytics | Filtered totals, group counts, frequent and recurring issues |
| POST | /bulk/upload | Body is text/csv. Returns 202 with job ID |
| GET | /bulk/{job_id}/status | Counts, state and row errors with line numbers |
| GET | /bulk/{job_id}/download | 200 CSV attachment when complete |

## Worked request
From the project root, use the following example with fictional data.

```bash
API=http://127.0.0.1:8000/api
curl -s -X POST "$API/tickets" -H 'Content-Type: application/json' \
  -d '{"title":"Payment problem","description":"My payment was deducted but my order failed.","customer_name":"Demo User","customer_email":"demo@example.com"}'
```

An example response excerpt in a fresh workspace follows. The full result also contains the UUID, UTC time, contact fields, reason strings, signed sentiment score, original classifier estimate, team alternatives, model version and source snapshots.

```json
{
  "title": "Payment problem",
  "status": "open",
  "priority": "High",
  "category": "Payment / Billing",
  "team": "Finance / Billing Support",
  "analysis": {"decision": null, "recommendations": [{"source_id": "H01"}]}
}
```

Use the returned UUID as ID. The following commands cover the review workflow.

```bash
ID=replace-with-ticket-uuid
curl -s "$API/tickets/$ID/similar"
curl -s -X PATCH "$API/tickets/$ID/feedback" -H 'Content-Type: application/json' -d '{"decision":"accepted"}'
curl -s -X PATCH "$API/tickets/$ID" -H 'Content-Type: application/json' -d '{"status":"resolved","resolution":"Checked the fictional settlement and confirmed the reversal."}'
curl -s "$API/analytics?priority=High"
curl -s -X POST "$API/categories" -H 'Content-Type: application/json' -d '{"name":"Course access","keywords":["course enrolment"],"team":"Customer Support"}'
curl -s -X POST "$API/bulk/upload" -H 'Content-Type: text/csv' --data-binary @frontend/public/example.csv
```

Set JOB to the returned upload ID. Poll until state is complete before downloading.

```bash
JOB=replace-with-job-uuid
curl -s "$API/bulk/$JOB/status"
curl -s "$API/bulk/$JOB/download" -o results.csv
```

## Validation and edge cases
The subject is 1–160 characters, description 1–5000 and customer name 1–100. Email must be valid. Names of fields are exact. Status accepts open, in_progress or resolved. Resolution is required for resolved and clears on reopening. Categories need a name, 1–12 distinct phrases of 3–70 characters and a known team.

Filters q, category, team, priority, sentiment and status work on both tickets and analytics. q searches title or description. Ticket listing supports limit 1–100 and non-negative offset. Data is sorted newest first.

CSV requires title, description, customer_name and customer_email. external_id is optional and must uniquely identify an imported record across all batches. A repeated external ID returns the existing row even if other fields change. Otherwise, matching normalised values across the four columns identify duplicates. Individual form submissions have independent UUIDs. A duplicate import does not overwrite the original. UTF-8 including an optional BOM is supported. Maximum 500 rows or 2,000,000 bytes.

| Failure | Response |
|---|---|
| Unknown UUID | 404 with {"detail":"Ticket not found"} |
| Invalid request fields | 422 with detail array containing loc, msg and type |
| Invalid CSV header or missing outcome | 422 with a readable detail string |
| No suggestion to review or unfinished download | 409 with a conflict explanation |
| Oversize CSV or wrong media type | 413 or 415 |
| Database fault | 503 with {"detail":"Database unavailable or not migrated"} |

A job uses queued, running, complete or failed. The process stores checkpoints after each ten rows. A stopped process can leave an unfinished job. Retry by sending the file again. Do not share job URLs or ticket details outside this local demonstration.
