# Dataset card · Support tickets v1

## Provenance
This fictional educational corpus was written with ChatGPT / Codex for this assignment. No customer logs, company records, external datasets or actual support fixes were imported. It contains no known genuine customer contacts. Names and addresses in the sample use demonstration values. The labels and drafted resolutions have not been reviewed by an independent support team. Use them to exercise a prototype, never as operational guidance.

## How the records are built
The three editable source tables are UTF-8 pipe-separated files in source/. Each scenarios.psv row describes one issue, two wordings, a priority and a routing team. The group prefix encodes one of eight categories. T is Technical Issue, B is Payment / Billing, A is Account / Authentication, P is Application Performance, F is Feature Request, D is Data / Reporting Issue, G is General Inquiry and O is Other. Each category has 20 groups.

The first report has a descriptive subject and neutral tone. The second uses a generic subject and a paraphrase, sometimes with positive or negative feedback. The scripted sentiment describes the intended tone. The same priority is attached to both reports, including when their emotional wording differs. Synthetic labels are imperfect, particularly when praise accompanies a failure. Negative and positive phrases use separate vocabularies by split. Changing the seed also changes these phrases. Freeze the seed when comparing models.

Critical means an active access risk, broad outage or business-critical loss. High denotes blocked operations or substantial financial impact. Medium denotes limited disruption. Low covers minor issues and general requests. Five vague scenarios deliberately have no priority. Their ten reports require clarification. The source uses provisional L codes for those rows and scripts/dataset.py overrides them with a blank label. Never train a priority classifier on the blanks. Team names and all code mappings are in scripts/dataset.py.

## Choosing the right file
| Path | Intended use |
|---|---|
| raw/original_tickets.csv | 320 generated rows before normalisation. Regenerated from the scenario catalogue. |
| processed/cleaned_tickets.csv | Complete base dataset with group, label, model text and split. Use for auditing. |
| processed/train.csv | 224 rows across 112 groups. Start classifier fitting here. |
| processed/validation.csv | 48 rows across 24 groups. Choose model settings and thresholds. |
| processed/test.csv | 48 rows across 24 groups. Reserve for final scoring. |
| processed/train_augmented.csv | Optional experiment. 224 original training rows plus 1,792 surface variations. Replaces train.csv in that experiment. |
| processed/history.csv | 22 fictional reference tickets for retrieval. Only the 19 resolved ones contain example outcomes. |
| processed/challenge.csv | 50 separate labelled probes, including 4 code-switching examples. Do not use for fitting. |
| sample/tickets.csv | Eight fictional four-field inputs compatible with the ticket creation schema. No database import is performed. |
| reports/eda.html | Interactive local report. Open directly in a browser. |
| reports/summary.json | Counts, word-length summaries, split checks and coverage. |
| reports/category_by_split.csv | Category distribution by split. |

## Model inputs and leakage controls
Use only the text column for a first category classifier. Fit vocabulary and any learned preprocessing on train.csv only. IDs encode category and must never enter the model. Team, labels, group, split, resolution, match IDs and expected action are also excluded from inputs. Do not concatenate the augmented set with the originals. The augmented set rephrases greetings and request context, adding no new issue types.

Seed 42 drives grouped sampling. For each category the script assigns 14 complete groups to training and three each to validation and test. It keeps T03 and T18 together because both describe broad outages. It selects the first seeded allocation covering all seven teams, four priorities and clarification cases in every split. Tests check for repeated normalised input or group IDs across splits. This cannot guarantee that no related ideas occur in different groups. Do not use the retrieval history as extra classification training data.

## Preprocessing and private data
Whitespace and Unicode are normalised. The modelling copy uses case folding and masks common emails and a subset of Indian mobile formats. The original title and description remain available. Negation, currency amounts, timing and error codes remain in context. These regexes cannot fully anonymise real records. Use the supplied fictional sources only and keep private records out of this directory. The script validates required fields, lengths, labels, conflicts and duplicate normalised text. The clean bundled data has zero exact duplicates. Tests inject duplicates and bad input to exercise those checks.

## Retrieval and abstention
For a retrieval experiment index only title and description from history.csv. Use only the challenge text as the query. Treat all historical examples as preceding the challenge prompts. expected_match is a single judged reference ID, including some open cases. Check hit rate at k for queries with an expected match. A correct match to an unresolved ticket does not supply a fix. The action labels are recommend for sourced fictional outcomes, abstain if there is no supported fix, and clarify if the problem is too vague. Empty match fields mean no supported match in this small catalogue. The challenge probes deliberately overlap the history and may address topics present in the main dataset. They are behavioural checks, not an independent sample of production traffic.

## Regeneration and limits
Run bash prepare-data.sh at the project root. It rebuilds the bundled generated CSVs and reports and never writes to the ticket database. To preserve the shipped outputs run bash prepare-data.sh --output /tmp/support-ticket-review. Modify the source files before rebuilding, not the generated CSVs. The splitter is intentionally designed for this fixed 20-group-per-category catalogue. A new corpus requires a reviewed grouping and split plan.

Only two critical scenarios appear in the default test partition. Repeated greetings and category balance are artificial. Keep raw counts alongside future metrics, and obtain independently labelled, permitted samples before drawing production conclusions.
