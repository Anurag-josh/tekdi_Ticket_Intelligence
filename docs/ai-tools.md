# 2. AI tools utilization and justification

## Development record
ChatGPT with Codex generated the implementation, test fixtures, scripts and report drafts for this project. The table documents the work performed during generation. It does not assert that a student independently wrote, verified or learned the material.

| Activity | Reason for assistance | How the output was used | Validation during development |
|---|---|---|---|
| Requirements and structure | Map the eight-page assignment to seven milestones | Split a starter into frontend, backend, data and reports | Cross-checked each required workflow and deliverable |
| Fictional support data | Create a reproducible practice set without using private company tickets | Wrote original scenarios, second wordings, tone phrases, references and probes | Checked label coverage, duplicates, group isolation, reruns and blank priorities |
| Pipeline design | Combine statistically learned signals with explicit business rules | Generated and revised Python features, logistic regression, latent semantic indexing, sentiment and routing policies | Compared validation settings, stored errors, inspected score cutoffs and added regression tests |
| Retrieval safeguards | Reduce unsupported solutions | Added source IDs, resolution checks, weak-candidate markings and manual review | Checked every suggested outcome against the historical text across 50 probes |
| Full-stack workflow | Implement the intake, review, analytics and CSV interfaces | Generated React, FastAPI, SQLAlchemy and migrations, then corrected integration issues | Ran unit and API tests and browser workflows against PostgreSQL and SQLite |
| Documentation and demo | Keep implementation choices and live explanations consistent | Wrote project notes, data card, API examples and a timed interactive review | Checked counts against JSON output and verified presentation navigation in the browser |

## Decisions and revisions
The first data split did not contain a critical validation ticket. The splitter was changed to require priority and team coverage. A short help request received a feature label, motivating a clarification rule. A similarity-filter indexing error surfaced during evaluation and was corrected. A critical data-loss example exposed an impact-rule gap. The initial test report remains available alongside the post-change regression run.

All activities could be completed without a coding assistant through manual implementation, labelling and testing. AI assistance shortened iteration and introduced assumptions that still require human validation. No external language model runs on live inputs. VADER supplies an existing sentiment lexicon. Scikit-learn fits the local statistical components using synthetic training examples.

## Student review before submission
The assignment asks for personal understanding and learning. Record the following in your own words after running the project. Do not attribute generation checks to yourself.

- Which files did you inspect, change or use unchanged?
- Which tests did you run and what did you observe?
- How would you explain a model probability, an impact override and a refusal to recommend?
- What did you learn from a prediction that was wrong? What would you change next?

Add any other tools you personally used, their purpose, changes and checks. The repository is an assisted starting point for an individual technical demonstration.
