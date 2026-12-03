"""Validate the supplied snapshot and build reproducible descriptive reports."""
import csv
import json
import math
from collections import Counter
from pathlib import Path
from html import escape

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "attached_assets/European_Bank_1796302988418.csv"
rows = list(csv.DictReader(SOURCE.open()))
numeric = ["Year", "CustomerId", "CreditScore", "Age", "Tenure", "Balance",
           "NumOfProducts", "HasCrCard", "IsActiveMember", "EstimatedSalary", "Exited"]
integer = set(numeric) - {"Balance", "EstimatedSalary"}
customers, rejected, missing, invalid_binary = [], 0, 0, 0
seen, duplicates = set(), 0
for raw in rows:
    missing += sum(v is None or v.strip() == "" for v in raw.values())
    try:
        row = dict(raw)
        for key in numeric:
            value = float(raw[key])
            if not math.isfinite(value) or (key in integer and value != int(value)):
                raise ValueError(key)
            row[key] = int(value) if key in integer else value
        if any(row[k] not in (0, 1) for k in ("HasCrCard", "IsActiveMember", "Exited")):
            invalid_binary += 1
            raise ValueError("Nonbinary")
        if not 1 <= row["NumOfProducts"] <= 4 or row["Balance"] < 0 or row["EstimatedSalary"] < 0:
            raise ValueError("Product or financial range")
        if not 18 <= row["Age"] <= 120 or not 0 <= row["Tenure"] <= 100:
            raise ValueError("Age or tenure range")
        if row["Geography"] not in ("France", "Spain", "Germany"):
            raise ValueError("Unknown geography")
        if any(not str(row[k]).strip() for k in ("Surname", "Gender")):
            raise ValueError("Missing category")
        if row["CustomerId"] in seen:
            duplicates += 1
            raise ValueError("Duplicate ID")
        seen.add(row["CustomerId"])
        customers.append(row)
    except (ValueError, TypeError, KeyError):
        rejected += 1

validation = dict(totalRows=len(rows), validRows=len(customers), rejectedRows=rejected,
                  duplicateIds=duplicates, missingValues=missing, binaryConsistent=invalid_binary == 0,
                  notes=["Binary encoding verified; real-world churn labels cannot be independently confirmed.",
                         "One cross-sectional 2025 snapshot; not a longitudinal customer history.",
                         "EUR is a presentation assumption; the source does not specify currency.",
                         "Product identities and transaction-level activity are not supplied."])
out = ROOT / "artifacts/api-server/data/bank.json"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(dict(customers=customers, source=SOURCE.name, validation=validation), separators=(",", ":")))

def group(label, cohort):
    n = len(cohort)
    exits = sum(r["Exited"] for r in cohort)
    rate = exits / n * 100 if n else None
    return (label, n, exits, f"{rate:.2f}%" if rate is not None else "N/A")

def table(entries):
    return "<table><thead><tr><th>Cohort</th><th>Customers</th><th>Exited</th><th>Churn</th></tr></thead><tbody>" + "".join(
        "<tr>" + "".join(f"<td>{escape(str(v))}</td>" for v in entry) + "</tr>" for entry in entries) + "</tbody></table>"

engagement = [group("Active" if v else "Inactive", [r for r in customers if r["IsActiveMember"] == v]) for v in (1, 0)]
products = [group(f"{v} product(s)", [r for r in customers if r["NumOfProducts"] == v]) for v in range(1, 5)]
cards = [group("Card holder" if v else "No card", [r for r in customers if r["HasCrCard"] == v]) for v in (1, 0)]
premium = [r for r in customers if r["Balance"] >= 100000]
inactive_premium = [r for r in premium if not r["IsActiveMember"]]
candidates = [r for r in inactive_premium if not r["Exited"]]
sticky = [r for r in customers if r["IsActiveMember"] and r["NumOfProducts"] == 2]
mismatch = [r for r in customers if r["EstimatedSalary"] >= 100000 and r["Balance"] < .1 * r["EstimatedSalary"]]
def score(r):
    return 50*r["IsActiveMember"] + 25*(r["NumOfProducts"] == 2) + 15*r["HasCrCard"] + 10*min(r["Tenure"]/10, 1)
tier = [group(label, [r for r in customers if lo <= score(r) < hi]) for label, lo, hi in
        [("Weak (0–39)", 0, 40), ("Developing (40–69)", 40, 70), ("Strong (70–100)", 70, 101)]]
cross = [group(f"{activity} / {balance}", [r for r in customers if r["IsActiveMember"] == a and (r["Balance"] >= 100000) == b])
         for activity, a in [("Active", 1), ("Inactive", 0)] for balance, b in [("Premium", True), ("Below premium", False)]]
geo = [group(v, [r for r in customers if r["Geography"] == v]) for v in ("France", "Germany", "Spain")]
active_rate = sum(r["Exited"] for r in customers if r["IsActiveMember"])/sum(r["IsActiveMember"] for r in customers)
inactive_rate = sum(r["Exited"] for r in customers if not r["IsActiveMember"])/sum(not r["IsActiveMember"] for r in customers)
ratio = inactive_rate / active_rate
card_ret = lambda v: 100*(1-sum(r["Exited"] for r in customers if r["HasCrCard"] == v)/sum(r["HasCrCard"] == v for r in customers))
retained = [r for r in customers if not r["Exited"]]
kpis = f"""<ul>
<li>Engagement Retention Ratio: {ratio:.2f}× inactive / active churn.</li>
<li>Product Depth Index: {sum(r['NumOfProducts'] for r in retained)/len(retained):.2f} products per retained customer.</li>
<li>High-Balance Disengagement Rate: {len(inactive_premium)/len(premium)*100:.2f}% of customers with balance ≥100,000 are inactive.</li>
<li>Credit Card Stickiness Score: {card_ret(1)-card_ret(0):.2f} percentage points, cardholder minus noncardholder retention.</li>
<li>Relationship Strength Index: {sum(map(score, customers))/len(customers):.2f}/100, mean descriptive score.</li></ul>"""
limitations = """<p>This is observational, cross-sectional evidence, not proof that engagement or additional products cause retention.
No churn dates, transaction histories, individual product identities or campaign outcomes are provided.
Product mix is limited to product count × card ownership; specific product bundles cannot be inferred.
Exited=1 is historical churn and must not be treated as a currently reachable retention candidate.
No predictive model, prospective validation or causal experiment was performed. Differences can reflect selection and confounding.</p>
<p>Currency is not declared in the CSV; the dashboard uses EUR for presentation only. The supplied file's institutional provenance is unverified.
References to Unified Mentor or the European Central Bank do not establish endorsement or that either supplied this dataset.
No external literature or current official banking statistics were used to calculate these results.</p>"""
recommendations = """<ol><li>Prioritize consent-based outreach to retained, inactive premium customers; ask about service friction before recommending products.</li>
<li>Pilot relevant second-product offers for single-product customers, using randomized holdouts to measure incremental retention and customer benefit.</li>
<li>Investigate three/four-product cohorts rather than assuming further cross-selling helps; the four-product cohort is small.</li>
<li>Use credit card ownership as context, not a strong standalone retention signal.</li>
<li>Monitor outcomes across regions and customer groups; do not use this heuristic to restrict credit, pricing, or service eligibility.</li>
<li>Collect transaction activity and product identities, establish a churn observation window, and evaluate time-based stability before operational scoring.</li></ol>"""
summary = f"""<h2>Executive findings</h2><p>The supplied 2025 snapshot contains {len(customers):,} customers and {sum(r['Exited'] for r in customers):,} historical exits
({sum(r['Exited'] for r in customers)/len(customers)*100:.2f}% churn). Inactive customers have {ratio:.2f} times active customers' observed churn.</p>
{table(engagement)}<p>Two products have the lowest observed churn, but three and four products do not improve loyalty in this sample.</p>{table(products)}
<p>At the illustrative 100,000 balance threshold, {len(inactive_premium):,} premium customers are inactive.
Of these, {len(candidates):,} are retained outreach candidates, holding {sum(r['Balance'] for r in candidates):,.2f} in balances.
Balances describe the sample, not a forecast of losses or recoverable revenue.</p>"""
paper = f"""<h2>Abstract</h2><p>This exploratory study evaluates associations between engagement, product utilization and historical bank customer churn.
The strongest descriptive separation is between active and inactive membership and between two-product and other product-count cohorts.
Financial value alone is not a sufficient basis for retention strategy.</p>
<h2>Data and validation</h2><p>Source: {escape(SOURCE.name)}. {len(rows):,} input rows; {len(customers):,} valid; {rejected} rejected;
{duplicates} duplicate identifiers; {missing} missing cells. Binary fields checked against 0/1. Binary consistency: {validation['binaryConsistent']}.
Year distribution: {escape(str(dict(Counter(r['Year'] for r in customers))))}. Cross-checking labels against bank records is outside the available evidence.</p>
<h2>Methods</h2><p>Churn = exited / cohort size; retention = 1 − churn. Each cohort is reported with its denominator.
Premium means balance ≥100,000 (analyst-selected, not a certified banking category).
Profiles overlap: active engaged, inactive disengaged, active single-product, inactive premium.</p>{summary}
<h2>Product and credit card utilization</h2>{table(cards)}
{table([group(f'{p} product(s), card={c}', [r for r in customers if r['NumOfProducts']==p and r['HasCrCard']==c]) for p in range(1,5) for c in (0,1)])}
<h2>Financial commitment and engagement</h2>{table(cross)}<p>Salary–balance mismatch is an exploratory flag: estimated salary ≥100,000 and balance below 10% of estimated salary.
{len(mismatch):,} customers match; this does not establish that salary is paid into this bank or that the balance is abnormal.</p>
<h2>Retention strength</h2><p>Score = 50×active +25×[exactly two products] +15×card +10×min(tenure/10,1).
Churn status is not an input. Weights are illustrative and analyst-defined, not statistically estimated or prospectively validated.
The two-product term was informed by this sample, so tier separation is exploratory and may not generalize.
Sticky profile = active and exactly two products.</p>{table([group('Sticky profile', sticky)])}{table(tier)}
<h2>Regional context</h2>{table(geo)}<h2>KPI definitions and full-sample values</h2>{kpis}
<h2>Recommendations</h2>{recommendations}<h2>Limitations and responsible use</h2>{limitations}
<h2>Conclusion</h2><p>Behavioral segmentation supports more targeted hypotheses than balance-only targeting.
Validate interventions experimentally and monitor longitudinal outcomes before claiming retention impact.</p>"""
executive = f"""{summary}<h2>Recommended government and oversight priorities</h2>{recommendations}
<h2>Measures to monitor</h2>{kpis}<h2>Evidence limitations</h2>{limitations}"""
style = """body{max-width:960px;margin:50px auto;padding:0 28px;font:16px/1.7 system-ui;color:#173b38;background:#f7faf9}h1{font-size:36px;line-height:1.2}h2{margin-top:36px;color:#11685a}table{width:100%;border-collapse:collapse;background:white;font-size:14px}td,th{padding:10px;border-bottom:1px solid #dce6e3;text-align:left}th{background:#e7f2ee}.eyebrow{letter-spacing:2px;font-size:12px;text-transform:uppercase}button{padding:10px 18px;background:#11685a;color:white;border:0;border-radius:6px;cursor:pointer}@media print{button{display:none}body{margin:0;background:white}h2{break-after:avoid}tr{break-inside:avoid}}"""
reports = ROOT / "artifacts/retention-intelligence/public/reports"
reports.mkdir(parents=True, exist_ok=True)
for slug, title, content in [("research-paper", "Customer Engagement & Product Utilization Analytics for Retention Strategy", paper),
                              ("executive-summary", "Executive Summary: Engagement-Driven Bank Retention", executive)]:
    (reports / f"{slug}.html").write_text(f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{title}</title><style>{style}</style></head><body><p class="eyebrow">Retain · Research briefing · 2025 snapshot</p><h1>{title}</h1><button onclick="window.print()">Print / Save as PDF</button>{content}</body></html>""")
print(json.dumps(validation))
print(f"Inactive premium: {len(inactive_premium)}; retained candidates: {len(candidates)}")
