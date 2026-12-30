# ClearDesk · 17-minute technical review

Open the running app and choose **Live demo** in the sidebar. Eight sections are available through the named controls and Next / Back. Leaving for a live workflow keeps the current section for this tab. Use the notes below to explain the design in your own words. Allow additional time for questions.

## 1. The problem · 1 minute
“Which should an agent investigate first, an angry request for a colour change or a calm report that nobody can open the portal?” Show that sentiment measures tone while urgency depends on impact. Explain that an agent still owns prioritisation and closure.

## 2. Architecture · 2 minutes
Trace the data from the React form to the FastAPI request schema, the shared service and a SQLAlchemy transaction. Point out that a CSV upload uses the same service. The list is paginated, details retain evidence, and outcome notes are separate from model results. SQLite makes the local setup simple. PostgreSQL is also supported.

## 3. Data · 2 minutes
Describe how two wordings of a single problem could produce an inflated evaluation if they landed in different splits. Show the EDA report. Point out the difference between 320 fictional reports, 160 groups, 224 training examples and the optional 2,016-row training expansion. Explain why group IDs, labels and resolutions must never become input features.

## 4. Model decisions · 2 minutes
Open backend/app/ml/pipeline.py. Trace the combined word and character features into logistic regression and then the separate rules. Explain the difference between a model probability and a routing override. A failed payment with a debit is financially significant. A negative tone alone cannot raise the priority.

## 5. Evidence · 2 minutes
Open Reference cases and compare H01 with H21. One contains an outcome and the other is unresolved. Explain the ranking blend, the minimum evidence requirement, the same-category check and the exclusion of critical cases. A weak candidate cannot be recommended. No generative model is used.

## 6. Live application · 5 minutes

Use a fresh local database for predictable results. Submit with Demo User and demo@example.com. Historical and custom rules can change what is shown in a reused workspace.

| Subject | Description | What to demonstrate |
|---|---|---|
| Payment problem | My payment was deducted but my order failed. | High impact, billing owner, source H01, feedback and status |
| Availability | The production site is down for all users. | Critical priority despite neutral wording, no automatically suggested resolution |
| Theme | I hate this bright screen. Please add dark mode. | Low priority despite negative sentiment |
| Help | Please help. | Clarification instead of an invented solution |

Accept a suggestion, reload and verify the stored choice. Record a fictional actual outcome before closing. Import frontend/public/example.csv twice, show the duplicate count and download the CSV. Use the priority filter on Overview. Return to Live demo and advance to Evaluation.

## 7. Evaluation · 2 minutes
Report the counts, including errors. Category was correct for 30 of 48 reports. The raw classifier reached 25. Initial priority was correct for 32 reports. After inspecting a missed critical case the rule was revised and the same-set result became 33. Explain why the second number needs a fresh independent test. The challenge set has 50 probes with 46 matching the expected action and source.

## 8. Limitations · 1 minute
Finish with the main risks. The catalogue is small, records are synthetic, and the evaluation is not representative of a live company. Discuss independent human labelling, calibration, access control, database scale and durable workers. Invite the evaluator to supply a new complaint.

## Prepare for follow-up questions
- How would you introduce a new issue type today? Show Categories, add a specific phrase and explain that the statistical classifier has not been retrained.
- How would you reduce false suggestions? Raise the similarity gate in a development branch and measure the trade-off on fresh reviewed examples.
- What happens if the server stops during import? Saved rows remain and the upload can be replayed. A production worker should resume automatically.
- What happens if a user revises a resolution? New cases use current outcomes. Older evidence remains a historical snapshot and needs revalidation.
