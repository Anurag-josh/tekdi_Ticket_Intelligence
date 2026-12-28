import React, { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Inbox,
  FileUp,
  BookOpen,
  Tags,
  Presentation,
  CodeXml,
  Plus,
  Layers3,
} from "lucide-react";
import { base } from "./api/client.js";
import { navigate, useData } from "./ui.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Tickets from "./pages/Tickets.jsx";
import TicketDetails from "./pages/TicketDetails.jsx";
import TicketForm from "./components/tickets/TicketForm.jsx";
import { Categories, Library, Import } from "./pages/Tools.jsx";
import Review from "./pages/Review.jsx";

const links = [
  ["overview", "Overview", LayoutDashboard],
  ["inbox", "Inbox", Inbox],
  ["import", "Import CSV", FileUp],
  ["history", "Reference cases", BookOpen],
  ["categories", "Categories", Tags],
  ["review", "Live demo", Presentation],
];

export default function App() {
  const [hash, change] = useState(location.hash);
  useEffect(() => {
    function onRoute() {
      change(location.hash);
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", onRoute);
    return () => window.removeEventListener("hashchange", onRoute);
  }, []);
  const [route, id] = hash.slice(1).split("/");
  const { data: catalog, reload, error } = useData("/categories");
  const props = { catalog, reload, id };
  const pages = {
    overview: Dashboard,
    inbox: Tickets,
    import: Import,
    ticket: TicketDetails,
    categories: Categories,
    history: Library,
    review: Review,
  };
  const key = pages[route] || route === "new" ? route : "overview";
  const Screen = pages[key];
  const title =
    key === "new"
      ? "New ticket"
      : key === "ticket"
        ? "Ticket details"
        : links.find((x) => x[0] === key)?.[1];
  return (
    <div className="shell">
      <aside>
        <div className="brand">
          <span>
            <Layers3 size={22} />
          </span>
          Relay
        </div>
        <small className="navlabel">Support desk</small>
        <nav>
          {links.map(([slug, label, Icon]) => (
            <a
              key={slug}
              className={
                slug === key || (slug === "inbox" && key === "ticket")
                  ? "active"
                  : ""
              }
              href={"#" + slug}
            >
              <Icon size={18} />
              {label}
            </a>
          ))}
        </nav>
        <div className="sidefoot">
          <a href={base + "/docs"} target="_blank" rel="noreferrer">
            <CodeXml size={18} />
            API docs
          </a>
          <small>
            Local workspace
            <br />
            Fictional data only
          </small>
        </div>
      </aside>
      <main>
        <header>
          <div>
            <span className="eyebrow">Ticket intelligence</span>
            <h1>{title}</h1>
          </div>
          {key !== "new" && (
            <a className="primary" href="#new">
              <Plus size={17} />
              New ticket
            </a>
          )}
        </header>
        {error && (
          <p role="alert">
            {error} <button onClick={reload}>Reconnect</button>
          </p>
        )}
        {key === "new" ? (
          <div className="workGrid">
            <article className="panel">
              <TicketForm onSaved={(t) => navigate("ticket/" + t.id)} />
            </article>
            <article className="panel">
              <h2>What to include</h2>
              <p>
                Describe the action that failed and its impact. Mention who is
                affected, relevant times and any troubleshooting already tried.
              </p>
              <div className="notice">
                Never enter credentials, payment details or private customer
                records.
              </div>
              <p className="muted">
                The desk records submission time automatically. Suggestions are
                for human review.
              </p>
            </article>
          </div>
        ) : (
          <Screen key={hash} {...props} />
        )}
      </main>
    </div>
  );
}
