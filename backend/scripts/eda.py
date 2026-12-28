"""Produce an offline HTML exploration report and machine-readable counts."""

import json

import pandas as pd


def counts(series):
    return {str(k): int(v) for k, v in series.value_counts().items()}


def make_report(output, raw, data, extra, history, challenge, seed):
    folder = output / "reports"
    folder.mkdir(exist_ok=True, parents=True)
    table = pd.crosstab(data.category, data.split)[["train", "validation", "test"]]
    table["total"] = table.sum(axis=1)
    table.to_csv(folder / "category_by_split.csv")
    length = data.text.str.split().str.len()
    rows = []
    for split in ["all", "train", "validation", "test"]:
        part = data if split == "all" else data[data.split == split]
        rows.append(
            {
                "name": split,
                "tickets": len(part),
                "groups": part.group_id.nunique(),
                "sentiment": counts(part.sentiment),
                "priority": counts(part.priority.replace("", "Clarify first")),
                "team": counts(part.team),
                "category": counts(part.category),
                "words": {
                    "min": int(length[part.index].min()),
                    "median": float(length[part.index].median()),
                    "p95": round(float(length[part.index].quantile(0.95)), 1),
                    "max": int(length[part.index].max()),
                },
            }
        )
    summary = {
        "seed": seed,
        "tickets": len(data),
        "split": counts(data.split),
        "raw_rows": len(raw),
        "duplicates_removed": len(raw) - len(data),
        "unassigned_priority": int(data.priority.eq("").sum()),
        "groups_across_splits": int(data.groupby("group_id").split.nunique().gt(1).sum()),
        "texts_across_splits": int(data.groupby("text").split.nunique().gt(1).sum()),
        "augmented_train_including_originals": len(extra),
        "history": counts(history.status),
        "challenge_actions": counts(challenge.expected_action),
        "distributions": rows,
    }
    (folder / "summary.json").write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")
    html = (
        HTML.replace("DATA_HERE", json.dumps(rows).replace("<", "\\u003c"))
        .replace("CATEGORY_TABLE", table.to_html(border=0))
        .replace("AUG_COUNT", str(len(extra)))
        .replace("N_CASES", str(len(challenge)))
    )
    (folder / "eda.html").write_text(html, encoding="utf-8")
    return summary


HTML = """<!doctype html>
<html lang="en">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Support ticket data · Milestone 2</title>
<style>
*{box-sizing:border-box}body{background:#f2f6f5;color:#162f33;font:16px/1.5 system-ui,sans-serif;margin:auto;padding:4vw;max-width:1160px}
h1{font-size:clamp(28px,5vw,48px);letter-spacing:-.045em;margin:10px 0}h2{font-size:19px;margin:0 0 16px}
small,dt{color:#486765}header>small{letter-spacing:.12em;color:#136b58;font-weight:bold}
nav{display:flex;flex-wrap:wrap;gap:6px;margin:22px 0}button{background:white;border:1px solid #c4d8d2;font:inherit;
color:#204840;padding:.45rem 1rem;border-radius:30px;cursor:pointer}button[aria-pressed=true]{background:#135c50;color:white}
section,article,dl{padding:22px;border:1px solid #d6e4df;border-radius:16px;background:white;margin:0}
#charts,.metrics{display:grid;grid-template-columns:repeat(2,1fr);gap:16px;margin-bottom:16px}
.metrics{grid-template-columns:repeat(4,1fr)}dd{font-size:30px;font-weight:700;margin:0}
.row{margin:8px 0;font-size:.92rem}.row div{display:flex;justify-content:space-between;gap:5px}
.row i{display:block;background:#167760;height:6px;border-radius:8px;margin-top:4px}
article:nth-child(even) i{background:#4568a1}section{overflow:auto}table{width:100%;border-collapse:collapse}
th,td{text-align:right;border-bottom:1px solid #e1ebe7;padding:8px}th:first-child{text-align:left}thead th{color:#47716b}
aside{background:#dff1e9;border-radius:14px;padding:18px;margin-top:16px}p{max-width:82ch}#note{color:#40625e}
@media(max-width:720px){#charts{grid-template-columns:1fr}.metrics{grid-template-columns:1fr 1fr}dl{padding:12px}th,td{padding:5px}table{font-size:13px}}
</style>
<header><small>SUPPORT DESK / DATA REVIEW</small><h1>What’s in the ticket dataset?</h1>
<p>Each fictional issue has two reports. Choose a split to inspect the labels and the length of the model input.</p></header>
<nav aria-label="Dataset split"></nav><main aria-live="polite"><div class="metrics"></div><div id="charts"></div></main>
<section><h2>Category counts across splits</h2>CATEGORY_TABLE</section>
<aside><b>How to interpret the numbers</b><br>The category balance is intentional. These counts describe synthetic examples and cannot estimate production demand.
A blank priority means the agent should ask for context. Historical records, N_CASES evaluation prompts and the optional AUG_COUNT-row training expansion are excluded from these charts.</aside>
<p id="note">The expansion includes the original training records. Compare against the base training set before deciding whether the variations help. Rare classes have very few independent examples.</p>
<script>
const data=DATA_HERE;
function show(item){
 document.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.key===item.name)));
 document.querySelector(".metrics").innerHTML=[["Tickets",item.tickets],["Issue groups",item.groups],["Median words",item.words.median],["95th percentile",item.words.p95]]
 .map(([k,v])=>'<dl><dt>'+k+'</dt><dd>'+v+'</dd></dl>').join("");
 const area=document.querySelector("#charts");area.replaceChildren();
 for(const key of ["category","sentiment","team","priority"]){
  const box=document.createElement("article");const title=document.createElement("h2");
  title.textContent=key.charAt(0).toUpperCase()+key.slice(1);box.append(title);
  for(const [label,n] of Object.entries(item[key])){
   const row=document.createElement("div");row.className="row";
   row.innerHTML="<div><span></span><b></b></div><i></i>";
   row.querySelector("span").textContent=label;
   row.querySelector("b").textContent=n+" · "+(100*n/item.tickets).toFixed(1)+"%";
   row.querySelector("i").style.width=(100*n/item.tickets)+"%";box.append(row);
  }area.append(box);
 }
}
for(const item of data){const button=document.createElement("button");button.dataset.key=item.name;
 button.textContent=item.name==="all"?"All tickets":item.name[0].toUpperCase()+item.name.slice(1);
 button.onclick=()=>show(item);document.querySelector("nav").append(button)}
show(data[0]);
</script></html>"""
