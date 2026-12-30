import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  ArrowDown,
  ShieldAlert,
  CheckCircle2,
  GitBranch,
} from "lucide-react";
import results from "../../../docs/evaluation/test.json";
import probes from "../../../docs/evaluation/retrieval.json";

function ProblemDiagram() {
  return (
    <div className="diagramBox" role="img" aria-label="Comparison showing why business impact outranks emotional tone">
      <div className="diagLabel">Triage Decision Matrix · Impact over Tone</div>
      <div className="diagCompare">
        <div className="diagCard warn">
          <div className="diagTag">Angry Tone · Low Impact</div>
          <strong>“I am losing patience! Add dark mode now!”</strong>
          <small>VADER: Negative (−0.65) · Category: Feature Request</small>
          <div className="diagResult">
            Priority: <span className="pill low">Low</span>
          </div>
        </div>
        <div className="diagCard danger">
          <div className="diagTag">Calm Tone · High Impact</div>
          <strong>“Checkout is returning 500 errors for all users.”</strong>
          <small>VADER: Neutral (0.00) · Category: Technical Issue</small>
          <div className="diagResult">
            Priority: <span className="pill critical">Critical</span>
          </div>
        </div>
      </div>
      <div className="diagCenterArrow">
        <ArrowDown size={16} aria-hidden="true" />
        <span>Agent queue sorts by impact &amp; evidence — never by anger alone</span>
      </div>
    </div>
  );
}

function ArchitectureDiagram() {
  return (
    <div className="diagramBox archWrap">
      <div className="between" style={{ marginBottom: 6 }}>
        <div className="diagLabel" style={{ marginBottom: 0 }}>
          End-to-End Architecture &amp; Data Flow
        </div>
        <span className="archLegend">100% Local · No External LLM</span>
      </div>
      <svg
        className="archSvg"
        viewBox="0 0 640 392"
        role="img"
        aria-label="ClearDesk system architecture: Single ticket and CSV intake flow through FastAPI and ticket_service into offline NLP, retrieval, and routing, then persist to SQLite or PostgreSQL for Agent Review and Analytics"
      >
        <defs>
          <marker
            id="arrowCoral"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#C23E1B" />
          </marker>
          <marker
            id="arrowMuted"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#78716C" />
          </marker>
          <filter id="nodeShadow" x="-4%" y="-8%" width="108%" height="120%">
            <feDropShadow
              dx="0"
              dy="1.5"
              stdDeviation="2"
              floodColor="#1C1917"
              floodOpacity="0.06"
            />
          </filter>
        </defs>

        {/* Offline AI Engine subtle zone */}
        <rect
          x="10"
          y="196"
          width="620"
          height="68"
          rx="12"
          fill="#FFF8F5"
          stroke="#E9C6B8"
          strokeDasharray="5 4"
        />
        <text x="22" y="209" className="svgZoneTag">
          OFFLINE AI &amp; TRIAGE ENGINE
        </text>

        {/* Connectors: Intake -> FastAPI */}
        <path
          d="M 165 50 C 165 65, 250 58, 250 74"
          fill="none"
          stroke="#C23E1B"
          strokeWidth="1.75"
          markerEnd="url(#arrowCoral)"
        />
        <path
          d="M 475 50 C 475 65, 390 58, 390 74"
          fill="none"
          stroke="#C23E1B"
          strokeWidth="1.75"
          markerEnd="url(#arrowCoral)"
        />

        {/* FastAPI <-> jobs */}
        <path
          d="M 452 96 L 496 96"
          fill="none"
          stroke="#78716C"
          strokeWidth="1.4"
          strokeDasharray="4 3"
          markerEnd="url(#arrowMuted)"
        />

        {/* FastAPI -> ticket_service */}
        <path
          d="M 320 118 L 320 136"
          fill="none"
          stroke="#C23E1B"
          strokeWidth="1.75"
          markerEnd="url(#arrowCoral)"
        />

        {/* categories -> ticket_service */}
        <path
          d="M 134 159 L 158 159"
          fill="none"
          stroke="#78716C"
          strokeWidth="1.4"
          strokeDasharray="4 3"
          markerEnd="url(#arrowMuted)"
        />

        {/* ticket_service -> 3 AI modules */}
        <path
          d="M 240 180 C 240 194, 111 188, 111 212"
          fill="none"
          stroke="#C23E1B"
          strokeWidth="1.6"
          markerEnd="url(#arrowCoral)"
        />
        <path
          d="M 320 180 L 320 212"
          fill="none"
          stroke="#C23E1B"
          strokeWidth="1.6"
          markerEnd="url(#arrowCoral)"
        />
        <path
          d="M 400 180 C 400 194, 529 188, 529 212"
          fill="none"
          stroke="#C23E1B"
          strokeWidth="1.6"
          markerEnd="url(#arrowCoral)"
        />

        {/* 3 AI modules -> Database */}
        <path
          d="M 111 256 C 111 271, 240 264, 240 278"
          fill="none"
          stroke="#C23E1B"
          strokeWidth="1.6"
          markerEnd="url(#arrowCoral)"
        />
        <path
          d="M 320 256 L 320 278"
          fill="none"
          stroke="#C23E1B"
          strokeWidth="1.6"
          markerEnd="url(#arrowCoral)"
        />
        <path
          d="M 529 256 C 529 271, 400 264, 400 278"
          fill="none"
          stroke="#C23E1B"
          strokeWidth="1.6"
          markerEnd="url(#arrowCoral)"
        />

        {/* Database -> Outputs */}
        <path
          d="M 240 322 C 240 335, 165 329, 165 342"
          fill="none"
          stroke="#C23E1B"
          strokeWidth="1.75"
          markerEnd="url(#arrowCoral)"
        />
        <path
          d="M 400 322 C 400 335, 475 329, 475 342"
          fill="none"
          stroke="#C23E1B"
          strokeWidth="1.75"
          markerEnd="url(#arrowCoral)"
        />

        {/* Row 1: Intake */}
        <g filter="url(#nodeShadow)">
          <rect x="55" y="6" width="220" height="44" rx="10" fill="#FFFFFF" stroke="#E7E2DA" />
          <text x="165" y="24" textAnchor="middle" className="svgTitle">Single Ticket (#new)</text>
          <text x="165" y="40" textAnchor="middle" className="svgSub">React form · Instant triage</text>
        </g>
        <g filter="url(#nodeShadow)">
          <rect x="365" y="6" width="220" height="44" rx="10" fill="#FFFFFF" stroke="#E7E2DA" />
          <text x="475" y="24" textAnchor="middle" className="svgTitle">CSV Upload (#import)</text>
          <text x="475" y="40" textAnchor="middle" className="svgSub">≤ 500 rows · Background job</text>
        </g>

        {/* Row 2: API + jobs */}
        <g filter="url(#nodeShadow)">
          <rect x="190" y="76" width="260" height="42" rx="10" fill="#FFF3EE" stroke="#E9C6B8" />
          <text x="320" y="94" textAnchor="middle" className="svgTitleAccent">FastAPI + Pydantic</text>
          <text x="320" y="109" textAnchor="middle" className="svgSub">Validates inputs &amp; SHA-256 dedup</text>
        </g>
        <g filter="url(#nodeShadow)">
          <rect x="498" y="76" width="130" height="42" rx="10" fill="#FAF8F5" stroke="#D6CFC5" />
          <text x="563" y="94" textAnchor="middle" className="svgTitle">jobs table</text>
          <text x="563" y="109" textAnchor="middle" className="svgSub">Saves every 10 rows</text>
        </g>

        {/* Row 3: categories + Shared Service */}
        <g filter="url(#nodeShadow)">
          <rect x="12" y="138" width="122" height="42" rx="10" fill="#FAF8F5" stroke="#D6CFC5" />
          <text x="73" y="156" textAnchor="middle" className="svgTitle">categories</text>
          <text x="73" y="171" textAnchor="middle" className="svgSub">Phrase rules</text>
        </g>
        <g filter="url(#nodeShadow)">
          <rect x="160" y="138" width="320" height="42" rx="10" fill="#1C1917" stroke="#1C1917" />
          <text x="320" y="156" textAnchor="middle" className="svgTitleDark">Shared ticket_service.py</text>
          <text x="320" y="171" textAnchor="middle" className="svgSubDark">Single atomic path for form &amp; CSV</text>
        </g>

        {/* Row 4: Offline AI Engine */}
        <g filter="url(#nodeShadow)">
          <rect x="20" y="214" width="182" height="42" rx="9" fill="#FFFFFF" stroke="#E7E2DA" />
          <text x="111" y="231" textAnchor="middle" className="svgTitle">1. Classify &amp; Tone</text>
          <text x="111" y="246" textAnchor="middle" className="svgSub">TF-IDF + LogReg · VADER</text>
        </g>
        <g filter="url(#nodeShadow)">
          <rect x="229" y="214" width="182" height="42" rx="9" fill="#FFFFFF" stroke="#E7E2DA" />
          <text x="320" y="231" textAnchor="middle" className="svgTitle">2. Hybrid Retrieval</text>
          <text x="320" y="246" textAnchor="middle" className="svgSub">TF-IDF · 48d SVD · Concepts</text>
        </g>
        <g filter="url(#nodeShadow)">
          <rect x="438" y="214" width="182" height="42" rx="9" fill="#FFFFFF" stroke="#E7E2DA" />
          <text x="529" y="231" textAnchor="middle" className="svgTitle">3. Route &amp; Summary</text>
          <text x="529" y="246" textAnchor="middle" className="svgSub">Impact · Team · ≤280c Excerpt</text>
        </g>

        {/* Row 5: Database */}
        <g filter="url(#nodeShadow)">
          <rect x="135" y="280" width="370" height="42" rx="10" fill="#292524" stroke="#C23E1B" strokeWidth="1.2" />
          <text x="320" y="298" textAnchor="middle" className="svgTitleDark">SQLite / PostgreSQL · SQLAlchemy + Alembic</text>
          <text x="320" y="313" textAnchor="middle" className="svgSubDark">tickets (1) ↔ (0..1) analyses · evidence JSON + feedback</text>
        </g>

        {/* Row 6: UI Outputs */}
        <g filter="url(#nodeShadow)">
          <rect x="55" y="344" width="220" height="42" rx="10" fill="#FFF3EE" stroke="#E9C6B8" />
          <text x="165" y="362" textAnchor="middle" className="svgTitleAccent">Agent Review (#ticket)</text>
          <text x="165" y="377" textAnchor="middle" className="svgSub">Accept/Reject · Save outcome</text>
        </g>
        <g filter="url(#nodeShadow)">
          <rect x="365" y="344" width="220" height="42" rx="10" fill="#FFF3EE" stroke="#E9C6B8" />
          <text x="475" y="362" textAnchor="middle" className="svgTitleAccent">Analytics (#overview)</text>
          <text x="475" y="377" textAnchor="middle" className="svgSub">Filtered KPIs &amp; drill-down</text>
        </g>
      </svg>
    </div>
  );
}

function DataDiagram() {
  const splits = [
    { label: "Training", count: 224, pct: 70, note: "TF-IDF + LogReg + 48d SVD", cls: "accent" },
    { label: "Validation", count: 48, pct: 15, note: "Rule & threshold tuning", cls: "blue" },
    { label: "Held-out Test", count: 48, pct: 15, note: "Final evaluation", cls: "dark" },
  ];
  return (
    <div className="diagramBox" role="img" aria-label="Grouped 320-ticket corpus split and 22-case reference catalogue">
      <div className="diagLabel">Grouped Split Architecture · Zero Scenario Leakage</div>
      <div className="diagNode dark" style={{ marginBottom: 12 }}>
        <GitBranch size={15} aria-hidden="true" />
        <span>
          <strong>160 Issue Scenarios × 2 Wordings = 320 Reports</strong> (8 categories × 40 each — paired wordings stay in the same split)
        </span>
      </div>
      <div className="diagSplitBar" aria-hidden="true">
        {splits.map((s) => (
          <div key={s.label} className={"diagSeg " + s.cls} style={{ width: s.pct + "%" }}>
            {s.pct}%
          </div>
        ))}
      </div>
      <div className="diagThree">
        {splits.map((s) => (
          <div className="diagNode" key={s.label}>
            <div>
              <strong>{s.label}: {s.count}</strong>
              <small>{s.note}</small>
            </div>
          </div>
        ))}
      </div>
      <div className="diagTwo" style={{ marginTop: 10 }}>
        <div className="diagNode soft">
          <strong>Reference Catalogue: 22 cases</strong>
          <small>19 resolved (suggestible) + 3 open (context only)</small>
        </div>
        <div className="diagNode soft">
          <strong>Retrieval Probes: 50 queries</strong>
          <small>Checks Hit@5 and action/source precision</small>
        </div>
      </div>
    </div>
  );
}

function DecisionsDiagram() {
  return (
    <div className="diagramBox" role="img" aria-label="Step-by-step analysis pipeline on a payment complaint">
      <div className="diagLabel">Example Trace: “My payment was deducted but my order failed”</div>
      <div className="diagPipe">
        <div className="diagNode">
          <strong>1. Preprocess</strong>
          <small>Normalize, mask PII, add concept tags: debit, failed, payment</small>
        </div>
        <ArrowRight size={16} className="diagFlowArrow" aria-hidden="true" />
        <div className="diagNode">
          <strong>2. TF-IDF + LogReg</strong>
          <small>Word (1–2) + Char (3–5) → predicted category + probability</small>
        </div>
        <ArrowRight size={16} className="diagFlowArrow" aria-hidden="true" />
        <div className="diagNode accent">
          <strong>3. Rule Override</strong>
          <small>debit + failed → Payment / Billing (custom phrases check first)</small>
        </div>
      </div>
      <div className="diagThree" style={{ marginTop: 12 }}>
        <div className="diagNode soft">
          <strong>Priority Engine</strong>
          <small>Financial loss detected → <span className="pill high">High</span></small>
        </div>
        <div className="diagNode soft">
          <strong>Team Routing</strong>
          <small>Primary: Finance / Billing Support</small>
        </div>
        <div className="diagNode soft">
          <strong>Tone &amp; Summary</strong>
          <small>VADER (−1..+1) + ≤280 char excerpt</small>
        </div>
      </div>
    </div>
  );
}

function EvidenceDiagram() {
  return (
    <div className="diagramBox" role="img" aria-label="Hybrid retrieval scoring and recommendation gate">
      <div className="diagLabel">Hybrid Retrieval &amp; Safety Gate</div>
      <div className="diagNode" style={{ marginBottom: 10 }}>
        <span>
          <strong>Similarity Score</strong> = 40% TF-IDF Cosine + 15% Latent SVD (48d) + 45% Concept Overlap
        </span>
      </div>
      <div className="diagCompare">
        <div className="diagCard">
          <div className="diagTag">Gate Conditions (Top #1 Match Only)</div>
          <ul className="diagList">
            <li>Score ≥ 0.36 &amp; (≥ 2 shared concepts or lexical ≥ 0.48)</li>
            <li>Status is <strong>resolved</strong> with a written outcome</li>
            <li>Category matches &amp; Priority ≠ Critical</li>
          </ul>
        </div>
        <div className="diagCard">
          <div className="diagTag">Two Separate Agent Actions</div>
          <ul className="diagList">
            <li><strong>Feedback:</strong> Accept or Reject suggestion (never closes ticket)</li>
            <li><strong>Resolve:</strong> Agent writes verified outcome separately</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function DemoFlowDiagram() {
  const steps = [
    { n: "1", title: "Submit Payment Ticket", detail: "Inspect category, reason, team & Accept/Reject", href: "#new", cta: "Open intake" },
    { n: "2", title: "Contrast Tone vs Impact", detail: "Calm outage (Critical) vs Angry request (Low) vs Vague (Clarify)", href: "#new", cta: "Try cases" },
    { n: "3", title: "Import CSV Twice", detail: "Upload example.csv → 8 created, then 8 duplicates", href: "#import", cta: "Open CSV" },
    { n: "4", title: "Filter & Add Category", detail: "Drill down from Overview & test custom phrase rules", href: "#overview", cta: "Open overview" },
  ];
  return (
    <div className="diagramBox" role="img" aria-label="Four-step live demonstration checklist">
      <div className="diagLabel">5-Minute Interactive Demo Script</div>
      <div className="diagFour">
        {steps.map((s) => (
          <a key={s.n} href={s.href} className="diagNode diagLinkCard">
            <span className="diagBadge">{s.n}</span>
            <strong>{s.title}</strong>
            <small>{s.detail}</small>
            <span className="diagAction">{s.cta} →</span>
          </a>
        ))}
      </div>
    </div>
  );
}

function EvaluationDiagram() {
  const tasks = [
    ["Classifier alone", results.model_category],
    ["Final category", results.category],
    ["Sentiment", results.sentiment],
    ["Priority", results.priority],
    ["Team", results.team],
  ];
  return (
    <div className="diagramBox">
      <div className="diagLabel">Visual Benchmark · Test Split (n = {results.category.n}) &amp; 50 Probes</div>
      <div className="diagCompare">
        <div className="diagCard">
          <div className="diagTag">Classification &amp; Triage Accuracy</div>
          {tasks.map(([label, metric]) => {
            const pctVal = Math.round((100 * metric.correct) / metric.n);
            return (
              <div className="bar" key={label}>
                <div className="between">
                  <span>{label}</span>
                  <b>{metric.correct}/{metric.n} ({pctVal}%)</b>
                </div>
                <div className="rail">
                  <i style={{ width: pctVal + "%" }} />
                </div>
              </div>
            );
          })}
        </div>
        <div className="diagCard">
          <div className="diagTag">Retrieval &amp; Recommendation Quality</div>
          <div className="diagMetricBig">
            <strong>{probes.hit_at_5} / {probes.queries_with_target}</strong>
            <span>Hit@5 on queries with a labelled reference</span>
          </div>
          <div className="diagMetricBig">
            <strong>{probes.action_and_source_correct} / 50</strong>
            <span>Exact expected action &amp; source match across 50 probes</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function LimitsDiagram() {
  return (
    <div className="diagramBox" role="img" aria-label="Comparison between current local prototype and production readiness requirements">
      <div className="diagLabel">Prototype Boundary vs Production Hardening</div>
      <div className="diagCompare">
        <div className="diagCard">
          <div className="diagTag">Current Local Prototype</div>
          <ul className="diagIconList">
            <li><ShieldAlert size={14} aria-hidden="true" /> <span>Single-user local desk (no auth/RBAC)</span></li>
            <li><ShieldAlert size={14} aria-hidden="true" /> <span>Synthetic 320-ticket corpus &amp; 22 cases</span></li>
            <li><ShieldAlert size={14} aria-hidden="true" /> <span>In-process FastAPI background CSV jobs</span></li>
          </ul>
        </div>
        <div className="diagCard">
          <div className="diagTag">Before Team Deployment</div>
          <ul className="diagIconList">
            <li><CheckCircle2 size={14} aria-hidden="true" /> <span>SSO, RBAC &amp; record-level access control</span></li>
            <li><CheckCircle2 size={14} aria-hidden="true" /> <span>Real ground-truth validation &amp; calibration</span></li>
            <li><CheckCircle2 size={14} aria-hidden="true" /> <span>Durable worker queue, vector index &amp; audit logs</span></li>
          </ul>
        </div>
      </div>
    </div>
  );
}

const sections = [
  {
    name: "The problem",
    time: 1,
    title: "Which customer needs help first?",
    diagram: ProblemDiagram,
    points: [
      "Customer support teams have to identify the issue, assess the impact and find an owner before they can investigate.",
      "An angry request for a new theme can wait. A quiet report of a company-wide outage needs immediate attention.",
      "ClearDesk puts the evidence next to the recommendation and leaves the decision with the agent.",
    ],
  },
  {
    name: "Architecture",
    time: 2,
    title: "One analysis path serves two intake methods",
    diagram: ArchitectureDiagram,
    points: [
      "React submits a single form or sends a UTF-8 CSV. FastAPI validates the inputs at the boundary.",
      "Both paths call the same ticket service. Each successful transaction stores the ticket and its analysis together.",
      "SQLAlchemy connects to SQLite or PostgreSQL. Alembic tracks schema changes. The model runs locally.",
    ],
  },
  {
    name: "Data",
    time: 2,
    title: "Paired reports stay together",
    diagram: DataDiagram,
    points: [
      "160 fictional issues have two customer wordings each. Each category has 40 reports.",
      "The grouped split holds both versions of each issue in one partition. Only training text goes into the learned vocabulary.",
      "The separate retrieval catalogue has 19 resolved cases and 3 open ones. These examples have no independent operational verification.",
    ],
  },
  {
    name: "Decisions",
    time: 2,
    title: "How a payment complaint is analysed",
    diagram: DecisionsDiagram,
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
    diagram: EvidenceDiagram,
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
    diagram: DemoFlowDiagram,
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
    diagram: EvaluationDiagram,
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
    diagram: LimitsDiagram,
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
  const Diagram = page.diagram;

  function go(n) {
    set(n);
    sessionStorage.setItem("reviewIndex", String(n));
  }

  useEffect(() => {
    function onKey(e) {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target?.tagName)) return;
      if (e.key === "ArrowRight") go((i + 1) % sections.length);
      if (e.key === "ArrowLeft" && i > 0) go(i - 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [i]);

  return (
    <div className="reviewWrap">
      <div className="reviewTabs" role="tablist" aria-label="Technical review sections">
        {sections.map((s, n) => (
          <button
            type="button"
            role="tab"
            aria-selected={i === n}
            key={s.name}
            className={i === n ? "primary reviewTab" : "secondary reviewTab"}
            onClick={() => go(n)}
          >
            {n + 1}. {s.name}
          </button>
        ))}
      </div>
      <article className="panel talk">
        <div className="between">
          <span className="eyebrow">
            Technical review · {i + 1} / 8 · {page.time} min
          </span>
          {page.link && (
            <a className="reviewCta" href={"#" + page.link}>
              {page.button} →
            </a>
          )}
        </div>
        <h2>{page.title}</h2>
        <div className="reviewSplit">
          <div className="reviewVisual">
            {Diagram && <Diagram />}
          </div>
          <div className="reviewNotes">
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
            <div className="reviewPoints">
              {page.points.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
        </div>
      </article>
      <div className="between">
        <button
          type="button"
          onClick={() => go(i - 1)}
          disabled={!i}
          className="secondary reviewNavBtn"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back
        </button>
        <small>17 min total · Use ← / → keys</small>
        <button
          type="button"
          className="primary reviewNavBtn"
          onClick={() => go((i + 1) % 8)}
        >
          {i === 7 ? "Restart" : "Next"}
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
