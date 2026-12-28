# Milestone 2 · Exploratory findings

The base corpus has 320 synthetic tickets representing 160 issue groups. All results below refer to the bundled seed 42 run. This records the preparation stage. Final metrics are in testing.md.

| Split | Groups | Tickets | Critical | High | Medium | Low | Clarify |
|---|---:|---:|---:|---:|---:|---:|---:|
| Train | 112 | 224 | 6 | 44 | 82 | 86 | 6 |
| Validation | 24 | 48 | 2 | 8 | 18 | 18 | 2 |
| Test | 24 | 48 | 4 | 8 | 14 | 20 | 2 |
| Total | 160 | 320 | 12 | 60 | 114 | 124 | 10 |

- All eight categories have 40 tickets. Each gets 28 training, 6 validation and 6 test examples. This balance is by design.
- Sentiment counts are 203 neutral, 77 negative and 40 positive. Compare a baseline with macro F1 and per-class recall.
- Each input contains a median of 13 whitespace-delimited words. The 95th percentile is 18. Longer conversations are underrepresented.
- Of the seven routing teams, Customer Support has 98 tickets and Infrastructure / DevOps has 18. Inspect the smaller team's errors separately.
- No group ID or normalised input text occurs in more than one split. All 10 blank priorities correspond to insufficient detail.
- Among 50 probes, 28 have a fictional sourced recommendation, 17 require abstention and 5 need clarification. Open tickets may be relevant matches while still requiring abstention.

## Original Milestone 3 experiment plan
1. Fit TF-IDF and logistic regression on train.csv using text and category. Establish a simple majority-class baseline.
2. Select hyperparameters and confidence cutoffs on validation.csv. Compare the optional augmented training set using the same unchanged validation partition.
3. Evaluate sentiment, impact and routing separately. Avoid inferring urgency directly from sentiment. Count the four critical test reports as just two underlying scenarios.
4. Evaluate retrieval against the separate history and challenge fixtures. Never present example resolutions as confirmed actions.
5. Freeze choices before scoring test.csv. Report errors alongside metrics and preserve the final seed and source version.
