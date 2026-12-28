# 3. Testing and evaluation

## Reproduction
Run bash checks.sh at the repository root with Python 3.12 and Node 24. It runs the automated tests, exports an optional model, recalculates validation, test and probe results and builds React. The release used Linux, Python 3.12, Node 24 and headless Chromium. The test environment is separate from the active application database. PostgreSQL was checked with the Vite development UI. SQLite was checked with the compiled UI served by FastAPI.

## Functional evidence

| Input or scenario | Expected result | Observed result | Status |
|---|---|---|---|
| Empty database without migrations | Live API, storage unavailable | Health 200, readiness 503 | Pass |
| Blank subject or invalid email | Reject before writing | 422, no row inserted | Pass |
| Valid ticket, restart and reopen | Same ID and stored analysis | 201, retrieved record identical | Pass |
| Unknown and malformed IDs | Missing vs invalid distinguished | 404 and 422 | Pass |
| Neutral platform-wide outage | Critical and manual review | Critical, no suggested outcome | Pass |
| Angry feature request | Low priority | Negative tone, low impact | Pass |
| Vague help request | Ask for detail | Clarify, no suggestion | Pass |
| Failed payment with debit | Billing case with source | High, H01 retrieved | Pass |
| Agent accepts then rejects | Persist latest feedback | Both decisions retrieved, status unchanged | Pass |
| Close without written resolution | Prevent closure | 422 | Pass |
| New category phrase | Route future matching ticket | Custom assignment saved | Pass |
| Three CSV rows, one repeated and one invalid | One new row and two exceptions | 1 created, 1 duplicate, 1 invalid | Pass |
| Re-import sample of eight | No duplicate records | 8 skipped and export downloaded | Pass |
| Invalid headers, encoding or oversize file | Reject upload | 422, 422 and 413 | Pass |
| Spreadsheet formula prefix | Neutralise active formula | Apostrophe added on export | Pass |
| Group collision and malformed labels | Fail validation | Exceptions raised by fixtures | Pass |
| Browser navigation at 390 px | No page-level horizontal overflow | All seven inspected routes fit | Pass |

All 36 Python tests and 3 JavaScript tests passed. The frontend production build succeeded. Browser checks are separate integration runs. The tests emitted two dependency warnings involving Starlette and AnyIO, and a SciPy solver option in scikit-learn. Docker was unavailable and the proposed Compose path was not executed. The application was not tested on a physical Mac.

## Model measurements
The evaluation has 48 synthetic reports from 24 issue groups. Accuracy counts exact matches. Macro precision measures how trustworthy predictions are across labels, macro recall measures the fraction recovered per label, and macro F1 balances those measures with equal label weight. Priority includes Clarify for deliberately incomplete reports. Confusion matrices use true labels as rows and predictions as columns in the accompanying JSON.

| Prediction | Correct | Accuracy | Macro precision | Macro recall | Macro F1 |
|---|---:|---:|---:|---:|---:|
| Logistic regression alone | 25/48 | 52.1% | 0.599 | 0.521 | 0.541 |
| Final category | 30/48 | 62.5% | 0.681 | 0.625 | 0.630 |
| Sentiment | 41/48 | 85.4% | 0.797 | 0.870 | 0.810 |
| Priority after revision | 33/48 | 68.8% | 0.717 | 0.689 | 0.673 |
| Primary team | 34/48 | 70.8% | 0.789 | 0.738 | 0.733 |

The initial priority result was 32/48, macro F1 0.639, critical recall 3/4. An example of widespread empty customer records was missed. After adding a general data-loss check and a contrasting individual-field test, priority reached 33/48 and critical recall 4/4 on the same records. This is a regression check influenced by test inspection. The four critical reports describe only two underlying situations. A fresh independent evaluation is required before claiming improved generalisation.

## Model comparison
The eight categories are equally balanced. A constant prediction would be right on 6/48 reports. On validation, raw logistic regression with C of 1 scored macro F1 0.648, the default C of 5 scored 0.630, and the augmented C of 5 variant scored 0.654. The default was a prespecified configuration for the combined rule and retrieval pipeline. It was retained for reproducibility. It did not win the standalone classifier comparison. Validate the full hybrid pipeline with each setting before changing the release. The augmented dataset repeats underlying issues and must never be counted as thousands of independent reports.

## Retrieval and decision quality
Of 50 authored probes, 33 had a specified source. Their gold ID appeared among up to five candidates in all 33 cases. This measures hit rate under the small fixture catalogue. The expected action and source matched for 46/50 probes. The system offered 25 suggestions, all sourced from the expected case in this check. It abstained from three expected suggestions and chose abstention instead of a clarification request once. No operational reliability can be inferred from a single synthetic catalogue.

## Error analysis
- S-T09-2 concerned overlapping UI text. The system returned Other and Clarify. Add independently worded UI examples and review the weak-confidence cutoff.
- S-G14-1 asked about the status of a prior request. A neutral query was assigned positive sentiment. Evaluate a support-specific sentiment model.
- S-D04-1 described missing branch sales. The system assigned Medium instead of High. Test additional expressions of office-wide impact.
- The C09 account lockout query retrieved H09 but declined to recommend. Examine the evidence threshold on a separate labelled set before lowering it.

Full machine-readable outputs are in docs/evaluation. Inspect initial-test.json, test.json, validation.json, comparison.json and retrieval.json. No automated correctness claim is made for every summary or for unrestricted customer language.
