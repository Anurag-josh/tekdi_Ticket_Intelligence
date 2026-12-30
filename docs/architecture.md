# 1. Solution architecture and technical design

## Problem, scope and acceptance criteria
Support agents need to identify the issue, judge impact, locate the right owner and review earlier outcomes. ClearDesk assists these decisions while retaining the original report and a separate record of agent feedback. It is an individual development project intended for local use with synthetic data.

A user can submit one ticket or a CSV, inspect persisted results, review matching cases, accept or reject advice, record an actual outcome and inspect a filtered dashboard. A successful recommendation must identify its source. Unknown cases can require clarification. Non-functional requirements include reproducible evaluation, consistent analysis across intake paths, validation, limited uploads, understandable predictions and separation of database and browser responsibilities.

## System and data flow

![Architecture and request flow](diagrams/architecture.svg)

React uses a single HTTP client. Vite proxies requests during development. In a single-server build, FastAPI serves the compiled assets. FastAPI validates with Pydantic and delegates business logic to ticket_service. SQLAlchemy sessions use SQLite for quick local setup or PostgreSQL for independent database operation. Alembic migrates the schema. No third-party LLM processes customer messages.

A submission creates a ticket with a random UUID and UTC time. The service flushes the new row, selects prior tickets, analyses the text, and commits the ticket and result in one transaction. Failed transactions are rolled back when the session closes. List responses omit direct customer contact fields. The detail view contains the original report, agent status and the stored analysis snapshot.

The CSV endpoint accepts bounded UTF-8 data and returns a job UUID. A background task takes a snapshot of historical and custom-category data for the entire batch. Each valid ticket is saved independently. Row outcomes are checkpointed every ten records and at completion. Concurrent duplicate inserts are protected by a unique fingerprint. Replays return earlier results. Data rows cannot become retrieval evidence for their own batch.

## Database design

![Database relationships](diagrams/database.svg)

| Table | Key and purpose |
|---|---|
| tickets | UUID, input text, synthetic contacts, indexed UTC date, status and optional resolution |
| analyses | Ticket UUID as primary and foreign key, four searchable labels, JSON evidence, decision and unique nullable CSV fingerprint |
| categories | Unique name, phrase list and routing team for future submissions |
| jobs | UUID, start time, state, total and JSON row results with ticket IDs |

Each ticket has zero or one analysis. Older rows may have none. Evidence preserves the model version, probability, rationale, summary, similarity scores, source IDs and the text shown to the agent. A later source edit does not retroactively change the snapshot. There is at most one suggestion per ticket. The latest acceptance or rejection is stored separately from ticket status. Resolving a ticket requires a written outcome. Reopening clears the current outcome. The prototype does not provide a full audit log.

## Model architecture

1. Normalise Unicode and whitespace, preserve negation and amounts, and mask common emails and some phone formats in the model input. The original text remains stored locally. Add domain markers for shared concepts such as debit, failure or refund.
2. Train on 224 synthetic tickets. Word unigrams and bigrams capture meaningful phrases. Character n-grams of length 3–5 tolerate small spelling variations. Two TF-IDF feature sets feed a multiclass logistic regression with C equal to 5. Only ticket text is used as input. The runtime fits once on demand in each process. The optional training command also writes an inspectable local artifact.
3. Keep the classifier's label and probability even when a higher-priority rule changes the displayed category. Specific payment, access, outage, reporting, performance and feature cues are considered before strong historical evidence. A weak unrecognised classification can fall back to Other. User-defined phrases can override category and team without retraining. Probability is the original model estimate and is not calibrated confidence for the rule-adjusted label.
4. VADER and extra support phrases score the description by clause. Strong positive and negative signals together set a mixed flag and favour the negative complaint. The score is a signed tone measure. The neutral band is between −0.4 and 0.4. Small wording changes, indirect complaints and code switching can mislead it.
5. Assess broad disruption, exposure of another account, large-scale data loss, financial consequences and operating scope before checking lower-impact requests. The priority engine never consumes the sentiment label. Sparse reports can receive Clarify. Route from category and content, giving a primary team and secondary candidates if relevant.
6. Rank sentences using issue concepts, numerical details, indicators of impact and original position. Return up to two excerpts in source order, limiting the excerpt to 280 characters and retaining the title. This avoids generation of new factual claims. It can omit secondary issues.

## Retrieval and recommendation

The reference catalogue contains 22 synthetic cases. The live service also compares up to 200 recent local tickets with analyses, excluding the current ticket. The search score combines 40% TF-IDF cosine, 15% non-negative cosine in a 48-dimensional latent semantic space and 45% shared concept overlap. Near-exact lexical matches receive their lexical score if higher. Truncated SVD is fitted on training text. These are local statistical embeddings, not pretrained transformer embeddings.

The result list shows at most five candidates. When a relevant match exists, up to two weaker candidates can provide additional context and are marked as weak. Some queries have fewer than three plausible results. Vague queries may return none. Only the strongest eligible result is used. It must be the top case, carry an outcome, be resolved and share the predicted category. It must score at least 0.36 and share at least two concepts or have lexical similarity of at least 0.48. Critical incidents go to manual review. The proposed text is copied from the historical record. A similarity score is not a probability that an action will fix the issue.

## Frontend and operational choices

The React hash routes cover Overview, Inbox, New ticket, Ticket details, Import CSV, Reference cases, Categories and Live demo. Filters are applied server-side. Aggregates count the current filtered tickets. Frequent issues group by strong historical reference where available, otherwise by normalised subject or short issue excerpt for generic subjects. These counts are approximate.

The guided review loads the evaluation JSON at build time. The interface does not require an AI subscription. SQLite is suitable for a single presenter. PostgreSQL provides a migration path for concurrent use. A separate vector service and worker queue would add operating complexity at this scale. The limited catalogue and lightweight local model make this a useful prototype but constrain recall and multilingual coverage.

## Execution, reliability and next steps

Run bash start.sh for development or follow the optional container instructions in README.md. FastAPI handles 422 validation errors without returning raw invalid contact fields, 404 missing IDs, 409 conflicts and 503 database availability failures. Environment files, databases and generated artifacts stay out of Git. Only local development is intended. Do not expose the service to a network or store sensitive records.

Before team deployment, add identity and permission checks, record-level access control, encryption and retention policies, private logging, monitored queues, durable job recovery, governance of recorded fixes and independent validation. Index historical vectors and move aggregation into SQL when data growth justifies it. Record model and data revisions together before enabling retraining.
