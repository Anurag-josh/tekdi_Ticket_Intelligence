import React, { useState } from "react";
import { ArrowRight, ArrowLeft } from "lucide-react";
import results from "../../../docs/evaluation/test.json";
import probes from "../../../docs/evaluation/retrieval.json";

const sections = [
  {
    name: "The problem",
    time: 1,
    title: "Which customer needs help first?",
    points: [
      "Customer support teams have to identify the issue, assess the impact and find an owner before they can investigate.",
      "An angry request for a new theme can wait. A quiet report of a company-wide outage needs immediate attention.",
      "Relay puts the evidence next to the recommendation and leaves the decision with the agent.",
    ],
  },
  {
    name: "Architecture",
    time: 2,
    title: "One analysis path serves two intake methods",
    points: [
      "React submits a single form or sends a UTF-8 CSV. FastAPI validates the inputs at the boundary.",
      "Both paths call the same ticket service. Each successful transaction stores the ticket and its analysis together.",
      "SQLAlchemy connects to SQLite or PostgreSQL. Alembic tracks schema changes. The model runs locally.",
    ],
    path: ["Intake", "Validation", "ML + routing", "Storage", "Agent review"],
  },
  {
    name: "Data",
    time: 2,
    title: "Paired reports stay together",
    points: [
      "160 fictional issues have two customer wordings each. Each category has 40 reports.",
      "The grouped split holds both versions of each issue in one partition. Only training text goes into the learned vocabulary.",
      "The separate retrieval catalogue has 19 resolved cases and 3 open ones. These examples have no independent operational verification.",
    ],
    path: ["224 training", "48 validation", "48 test"],
  },
  {
    name: "Decisions",
    time: 2,
    title: "How a payment complaint is analysed",
    points: [
      "Word and character TF-IDF features feed logistic regression. Known phrases can override a weak prediction.",
      "A debit together with a failed purchase triggers a financial-impact rule. The primary owner is Finance / Billing Support.",
      "VADER scores tone. The summariser extracts the customer’s words. Neither component sets urgency.",
    ],
  },
  {
    name: "Evidence",
    time: 2,
    title: "A match needs supporting evidence",
    points: [
      "The desk ranks past cases by TF-IDF cosine similarity, a 48-dimensional local embedding and shared concepts.",
      "The closest case must be resolved, relevant and in the same category. A critical incident goes to manual review.",
      "Accepting a suggestion records feedback. Closing the ticket requires a separate account of what actually worked.",
    ],
    link: "history",
    button: "Inspect reference cases",
  },
  {
    name: "Live demo",
    time: 5,
    title: "Four checks in the running application",
    points: [
      "Submit a failed payment and inspect the category, reason, team, source and feedback controls.",
      "Compare a neutral outage with an angry request for a feature. Submit a vague report to see the clarification flow.",
      "Import the sample CSV twice. Download its results and check the duplicate rows. Open Overview and filter by priority.",
    ],
    link: "new",
    button: "Start the live walkthrough",
  },
  {
    name: "Evaluation",
    time: 2,
    title: "Where human review matters",
    points: [
      "48 synthetic reports cover 24 situations. Priority rose from 32 to 33 correct after a data-loss rule change. This rerun uses the same cases.",
      "The retrieval check found the labelled reference in the first five results for " +
        probes.hit_at_5 +
        " of " +
        probes.queries_with_target +
        " queries with a reference.",
      "The expected action and source matched on " +
        probes.action_and_source_correct +
        " of 50 probes. The examples come from the same fictional domain.",
    ],
    metrics: true,
  },
  {
    name: "Limits",
    time: 1,
    title: "What to validate before a shared deployment",
    points: [
      "Get permission for representative cases and independent labels. Recheck critical recall on a larger set of incidents.",
      "Calibrate thresholds by category, expand language coverage and add a process for reviewing historical resolutions.",
      "Add access controls, operational monitoring and a durable queue before exposing this local prototype to a team.",
    ],
  },
];

export default function Review() {
  const [i, set] = useState(() =>
    Math.min(
      7,
      Math.max(0, Number(sessionStorage.getItem("reviewIndex")) || 0),
    ),
  );
  const page = sections[i];
  function go(n) {
    set(n);
    sessionStorage.setItem("reviewIndex", String(n));
  }
  return (
    <div className="stack">
      <div className="actions">
        {sections.map((s, n) => (
          <button
            key={s.name}
            className={i === n ? "primary" : "secondary"}
            onClick={() => go(n)}
          >
            {s.name}
          </button>
        ))}
      </div>
      <article className="panel talk">
        <span className="eyebrow">
          Technical review · {i + 1} / 8 · {page.time} min
        </span>
        <h2>{page.title}</h2>
        {page.path && (
          <div className="actions my-6">
            {page.path.map((s, k) => (
              <React.Fragment key={s}>
                {k > 0 && <ArrowRight size={18} />}
                <strong className="notice">{s}</strong>
              </React.Fragment>
            ))}
          </div>
        )}
        {page.metrics && (
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Correct</th>
                  <th>Macro F1</th>
                </tr>
              </thead>
              <tbody>
                {[
                  "model_category",
                  "category",
                  "sentiment",
                  "priority",
                  "team",
                ].map((k) => (
                  <tr key={k}>
                    <td>
                      {k === "model_category"
                        ? "Classifier alone"
                        : k === "category"
                          ? "Final category"
                          : k}
                    </td>
                    <td>
                      {results[k].correct}/{results[k].n}
                    </td>
                    <td>{results[k].macro_f1.toFixed(3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {page.points.map((p) => (
          <p key={p}>{p}</p>
        ))}
        {page.link && (
          <a className="inline-block mt-4" href={"#" + page.link}>
            {page.button} →
          </a>
        )}
      </article>
      <div className="between">
        <button onClick={() => go(i - 1)} disabled={!i} className="secondary">
          <ArrowLeft size={16} />
          Back
        </button>
        <small>17 min total</small>
        <button className="primary" onClick={() => go((i + 1) % 8)}>
          {i === 7 ? "Restart" : "Next"}
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
