---
name: phishing-simulation-assessment
description: Assess multi-year phishing simulation results as an independent cybersecurity performance assessor and produce a management-ready report - data validation, Positive / Neutral / Failed KPI trends with percentage-point and relative change, confidence intervals and significance tests, strengths, weaknesses, control gaps, root-cause table, KPI ratings, prioritized recommendations, 0-12 month roadmap and charts, as one HTML file. Use for "phishing simulation results", "phishing KPI report", "three-year phishing analysis", "security awareness performance", "human risk assessment", "تحليل نتائج التصيد", "تقرير محاكاة التصيد", "مؤشرات التوعية الأمنية".
---

# phishing-simulation-assessment

Turns phishing simulation results for consecutive years (three by default) into a 20-section assessment report
for a CISO, risk committee or internal audit. `scripts/phish_report.py` computes every figure and draws every
chart from one `data.json`, so no number in the report is typed by hand.

## Rules that do not bend

- Never invent data, percentages, targets or findings. If the user has not supplied the results, ask for them
  and stop; `assets/sample-data.json` is for showing the format only and prints a SAMPLE banner.
- Use the source's own definitions of Positive, Neutral and Failed. Quote them in `definitions`. If the source
  does not define a category, leave it empty: the report then says the meaning is unverified.
- Do not merge categories. Anything that is not Positive, Neutral or Failed goes in `other` under its own name.
- Counts in, percentages out. Enter counts; if the source gives only percentages, ask for the denominators.
- A cause is a hypothesis until evidence confirms it. A gap is "Confirmed" only when it is visible in the
  supplied material itself. A simulation failure is not a security incident.
- Targets go in `targets` only when the organization approved them. Otherwise leave it empty: formal ratings
  become "Not Assessable" and the report offers provisional benchmarks labelled as suggestions.

## Steps

1. **Read everything supplied** (workbooks, every sheet, tables, charts, notes). Find: counts per category per
   year, reported totals, how each category is defined, population and employees tested, number of campaigns,
   any breakdown of failures (clicked, submitted credentials), repeat failers, approved KPI targets, and any
   statement that the population, definitions or method changed.
2. **Build `data.json`** from `assets/data.template.json`.
   - Row-level export (one row per recipient per campaign): save as CSV and run
     `python3 scripts/aggregate_rows.py export.csv --year-col Year --result-col Result --map "Reported=positive,No Action=neutral,Clicked=failed" --employee-col Email --campaign-col Campaign > data.json`.
     It counts duplicates, missing results, unique employees, repeat failers and the overlap of employees
     between years. Then fill in organization, definitions and targets.
   - Summary tables: type the counts in. Put the source's stated total in `reported_total` so the script
     can reconcile it.
   - `methodology`: `same_population`, `definition_changes`, `methodology_changes` are `true`/`false`/text when
     the source says so and `null` when it does not (reported as "not stated", never assumed).
     `pass_definition` is `"positive_only"`, `"positive_and_neutral"` or `null`.
   - `unit_is_outcomes: true` when one employee can appear more than once in a year's counts.
   - `targets` keys: `failure_rate_max`, `positive_rate_min`, `neutral_rate_max`, `pass_rate_min`, `coverage_min` (percent).
3. **Run** `python3 scripts/phish_report.py data.json -o report.html --json analysis.json`. It stops on
   malformed counts and prints the data-quality limitations. Resolve what can be resolved with the user;
   the rest stays in section 4 of the report.
4. **Challenge the output.** Read `analysis.json` and the report as an assessor: does the verdict follow from
   the figures, is anything in the source (a note, a department table, a chart) not reflected? Add what the
   engine cannot know as `assessor_notes` in `data.json`, keyed by section number (`{"12": "..."}`), each
   written as observation, evidence, analysis, risk, recommendation, and re-run. Do not edit numbers in the HTML.
5. **Check it in a browser** (Playwright, 1200 px wide): no clipped labels, no console errors, tables readable.
6. **Deliver** `report.html` (prints to PDF from the browser) and answer the five executive questions in the
   reply, taken from section 20.

## What the engine does

- **Validation:** totals reconcile to reported totals, breakdowns sum, denominator change over 10% between
  years, same-population and definition consistency, campaign volume, duplicates and missing values.
- **KPIs:** positive, neutral, failure rate; pass rate only when the source defines a pass; coverage; exposure
  band. For each: every year, year-over-year and whole-period change in percentage points and relative percent,
  strongest and weakest year, 95% Wilson interval.
- **Statistics:** two-proportion z-test for each pair of years, Cochran-Armitage trend test across all years,
  5% level. The report states that p-values are approximate when the same employees are tested repeatedly.
- **Findings:** strengths and weaknesses are raised only past an evidence threshold (1 pp movement, or the
  latest year against target or benchmark); each carries evidence, analysis, risk and KPI. Gaps are split into
  confirmed and potential. Root-cause rows list hypotheses and the evidence needed.
- **Ratings:** gap to target relative to the target: 20% better = Exceeds, at target = Meets, up to 20% worse =
  Partially Meets, up to 50% worse = Below, beyond = Critical Attention Required, no target = Not Assessable.
- **Recommendations:** chosen by which findings fired, with priority, expected outcome, KPI, timeline and
  owner, placed on a priority-by-effort matrix and a 0-3 / 3-6 / 6-12 month roadmap.
- **Charts** (inline SVG, zero baseline, light and dark): rates by year, counts by category, change in
  percentage points, 100% distribution, failure rate with confidence intervals; plus scorecard, strengths
  versus weaknesses, priority matrix and roadmap.

## Limits

Standard library only, Python 3.8+. Works with two or more years; the wording assumes three. It does not
read Excel itself: read the workbook with the xlsx skill or save sheets as CSV. Per-department or per-campaign
analysis is not built in; when the source has it, analyse it separately and report it through `assessor_notes`.
English report text; category names are fixed to Positive, Neutral, Failed.
