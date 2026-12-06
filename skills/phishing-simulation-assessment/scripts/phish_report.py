#!/usr/bin/env python3
"""Multi-year phishing simulation assessment: validates the data, computes every KPI,
runs the statistical tests and writes a management report as one HTML file.

    python3 phish_report.py data.json -o report.html [--json analysis.json]

Standard library only. Every number in the report is computed from data.json;
nothing is typed by hand. See ../assets/data.template.json for the input format.
"""
import argparse
import html
import json
import math
import sys
from datetime import date

CATS = ("positive", "neutral", "failed")
CAT_LABEL = {"positive": "Positive", "neutral": "Neutral", "failed": "Failed"}
ALPHA = 0.05
# Assessor's provisional benchmarks. Shown only when the organization supplies no approved targets,
# and always labelled as suggestions.
PROVISIONAL = {"failure_rate_max": 5.0, "positive_rate_min": 60.0, "coverage_min": 95.0}
RISK_BANDS = ((5.0, "Low"), (10.0, "Moderate"), (20.0, "Elevated"), (math.inf, "High"))

esc = html.escape


# ---------------------------------------------------------------- statistics
def wilson(k, n, z=1.959964):
    if n == 0:
        return (0.0, 0.0)
    p = k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return (max(0.0, c - h) * 100, min(1.0, c + h) * 100)


def p_two_sided(z):
    return math.erfc(abs(z) / math.sqrt(2))


def two_prop(k1, n1, k2, n2):
    """Two-proportion z-test (pooled). Returns (z, p) or None when it cannot be computed."""
    if min(n1, n2) == 0:
        return None
    pool = (k1 + k2) / (n1 + n2)
    se = math.sqrt(pool * (1 - pool) * (1 / n1 + 1 / n2))
    if se == 0:
        return None
    z = (k2 / n2 - k1 / n1) / se
    return (z, p_two_sided(z))


def trend_test(ks, ns):
    """Cochran-Armitage test for a linear trend in proportions across ordered years."""
    N, K = sum(ns), sum(ks)
    if N == 0 or K in (0, N) or len(ks) < 3:
        return None
    p = K / N
    s = list(range(len(ks)))
    sbar = sum(n * x for n, x in zip(ns, s)) / N
    t = sum(x * (k - n * p) for x, k, n in zip(s, ks, ns))
    var = p * (1 - p) * sum(n * (x - sbar) ** 2 for n, x in zip(ns, s))
    if var <= 0:
        return None
    z = t / math.sqrt(var)
    return (z, p_two_sided(z))


# ---------------------------------------------------------------- formatting
def pct(x, d=1):
    return "n/a" if x is None else f"{x:.{d}f}%"


def pp(x):
    return "n/a" if x is None else f"{x:+.1f} pp"


def rel(x):
    return "n/a" if x is None else f"{x:+.1f}%"


def num(x):
    return "n/a" if x is None else f"{x:,}"


def pval(p):
    if p is None:
        return "n/a"
    return "p\u00a0<\u00a00.001" if p < 0.001 else f"p\u00a0=\u00a0{p:.3f}"


def sig_word(p):
    if p is None:
        return "not testable"
    return "statistically significant" if p < ALPHA else "not statistically significant"


# ---------------------------------------------------------------- load + validate
def load(path):
    with open(path, encoding="utf-8") as f:
        d = json.load(f)
    years = d.get("years") or []
    if len(years) < 2:
        sys.exit("data.json needs at least two years under 'years' (three for the full assessment).")
    for y in years:
        for c in CATS:
            v = y.get(c)
            if not isinstance(v, int) or isinstance(v, bool) or v < 0:
                sys.exit(f"Year {y.get('label')}: '{c}' must be a non-negative whole number (a count, not a percentage).")
        y["label"] = str(y.get("label", "?"))
        y.setdefault("other", {})
    return d


def validate(d, A):
    """Returns a list of (severity, check, result) rows. severity: ok | note | warn | error."""
    Y, out = A["years"], []
    m = d.get("methodology") or {}
    n = len(Y)
    out.append(("ok" if n == 3 else "warn", "Completeness of the period",
                f"{n} year(s) supplied: {', '.join(y['label'] for y in Y)}."
                + ("" if n == 3 else " The assessment is designed for three consecutive years; conclusions are limited accordingly.")))
    for y in Y:
        src = y["src"]
        rt = src.get("reported_total")
        if rt is not None:
            if rt == y["n"]:
                out.append(("ok", f"{y['label']}: total reconciles", f"Categories sum to the reported total ({num(rt)})."))
            else:
                out.append(("error", f"{y['label']}: total does not reconcile",
                            f"Categories sum to {num(y['n'])} but the source reports {num(rt)} (difference {rt - y['n']:+,}). "
                            "Rates in this report use the sum of the categories as the validated denominator."))
        else:
            out.append(("note", f"{y['label']}: total not independently stated",
                        f"No reported total was supplied; the denominator is the sum of the categories ({num(y['n'])})."))
        for k, bd in (("failed", "failed_breakdown"), ("positive", "positive_breakdown")):
            b = src.get(bd)
            if b and sum(b.values()) != src[k] and not src.get(bd + "_overlapping"):
                out.append(("warn", f"{y['label']}: {CAT_LABEL[k]} breakdown",
                            f"Breakdown sums to {num(sum(b.values()))}, the {CAT_LABEL[k]} total is {num(src[k])}. "
                            "The sub-categories may overlap (one person can click and submit) or be incomplete."))
        if y["n"] == 0:
            out.append(("error", f"{y['label']}: no outcomes", "The year has zero valid test outcomes."))
        if src.get("duplicates"):
            out.append(("warn", f"{y['label']}: duplicate records", f"{num(src['duplicates'])} duplicate record(s) reported in the source."))
        if src.get("missing"):
            out.append(("warn", f"{y['label']}: missing values", f"{num(src['missing'])} record(s) with missing classification, excluded from the denominator."))
        if src.get("population") and src.get("tested_employees") and src["tested_employees"] > src["population"]:
            out.append(("error", f"{y['label']}: coverage above 100%", "More employees tested than the stated population; one of the two figures is wrong."))
    # denominator stability
    ns = [y["n"] for y in Y]
    for a, b in zip(Y, Y[1:]):
        if a["n"]:
            ch = (b["n"] - a["n"]) / a["n"] * 100
            if abs(ch) > 10:
                out.append(("warn", f"Denominator change {a['label']} to {b['label']}",
                            f"Valid outcomes moved from {num(a['n'])} to {num(b['n'])} ({ch:+.1f}%). "
                            "A change this large can reflect a different population, campaign volume or scope, so rates are compared with caution."))
    if max(ns) and (max(ns) - min(ns)) / max(ns) <= 0.10:
        out.append(("ok", "Denominator stability", "Valid outcomes stay within 10% across the period."))
    sp = m.get("same_population")
    if sp is True:
        out.append(("ok", "Same population tested each year", m.get("same_population_note") or "Confirmed by the source."))
    elif sp is False:
        out.append(("warn", "Same population tested each year", (m.get("same_population_note") or "The source indicates the tested population changed.")
                    + " Year-over-year movements may partly reflect who was tested."))
    else:
        out.append(("note", "Same population tested each year", "Not stated in the supplied material. It cannot be confirmed that the same employees were tested each year."))
    for key, label in (("definition_changes", "Category definitions"), ("methodology_changes", "Testing methodology and difficulty")):
        v = m.get(key)
        if v is None:
            out.append(("note", label, "The source does not state whether this changed during the period; consistency is assumed, not verified."))
        elif v is False or v == "":
            out.append(("ok", label, "Unchanged across the period according to the source."))
        else:
            out.append(("warn", label, f"Changed during the period: {v}"))
    camps = [y["src"].get("campaigns") for y in Y]
    if all(c is not None for c in camps):
        sev = "ok" if len(set(camps)) == 1 else "warn"
        out.append((sev, "Campaign volume", "Campaigns per year: " + ", ".join(f"{y['label']}: {c}" for y, c in zip(Y, camps))
                    + ("." if sev == "ok" else ". Different testing frequency affects how often each employee was exposed.")))
    else:
        out.append(("note", "Campaign volume", "Number of campaigns per year not supplied; testing frequency cannot be assessed."))
    if d.get("unit_is_outcomes"):
        out.append(("note", "Unit of analysis", "Counts are test outcomes (emails), not unique employees. One employee can appear several times, "
                    "so confidence intervals are narrower than they would be per employee."))
    return out


# ---------------------------------------------------------------- analysis
def analyse(d):
    A = {"org": d.get("organization") or "the organization", "unit": "test outcomes" if d.get("unit_is_outcomes") else "employees"}
    Y = []
    for src in d["years"]:
        other = {str(k): int(v) for k, v in (src.get("other") or {}).items()}
        n = sum(src[c] for c in CATS) + sum(other.values())
        y = {"label": src["label"], "n": n, "src": src, "other": other, "count": {c: src[c] for c in CATS}}
        y["rate"] = {c: (src[c] / n * 100 if n else None) for c in CATS}
        y["ci"] = {c: wilson(src[c], n) for c in CATS}
        y["other_rate"] = {k: (v / n * 100 if n else None) for k, v in other.items()}
        pop, tested = src.get("population"), src.get("tested_employees")
        y["coverage"] = tested / pop * 100 if pop and tested is not None else None
        fb = src.get("failed_breakdown") or {}
        y["cred"] = next((v for k, v in fb.items() if "cred" in k.lower() or "submit" in k.lower() or "data" in k.lower()), None)
        y["repeat"] = src.get("repeat_failers")
        Y.append(y)
    A["years"] = Y
    pairs = [(i, i + 1) for i in range(len(Y) - 1)]
    if len(Y) > 2:
        pairs.append((0, len(Y) - 1))
    A["pairs"] = pairs
    A["cmp"] = {}
    for c in CATS:
        rows = []
        for i, j in pairs:
            a, b = Y[i], Y[j]
            ra, rb = a["rate"][c], b["rate"][c]
            t = two_prop(a["count"][c], a["n"], b["count"][c], b["n"])
            rows.append({"from": a["label"], "to": b["label"], "ra": ra, "rb": rb,
                         "pp": None if None in (ra, rb) else rb - ra,
                         "rel": None if None in (ra, rb) or ra == 0 else (rb - ra) / ra * 100,
                         "abs": b["count"][c] - a["count"][c], "p": t[1] if t else None, "span": j - i > 1})
        A["cmp"][c] = rows
    A["trend"] = {}
    for c in CATS:
        t = trend_test([y["count"][c] for y in Y], [y["n"] for y in Y])
        A["trend"][c] = {"p": t[1] if t else None, **shape([y["rate"][c] for y in Y])}
    pd_ = (d.get("methodology") or {}).get("pass_definition")
    A["pass_def"] = pd_
    for y in Y:
        if pd_ == "positive_and_neutral":
            y["pass"] = (y["count"]["positive"] + y["count"]["neutral"]) / y["n"] * 100 if y["n"] else None
        elif pd_ == "positive_only":
            y["pass"] = y["rate"]["positive"]
        else:
            y["pass"] = None
        y["non_fail"] = 100 - y["rate"]["failed"] if y["rate"]["failed"] is not None else None
        y["risk_band"] = next(b for lim, b in RISK_BANDS if y["rate"]["failed"] < lim) if y["rate"]["failed"] is not None else "n/a"
    best = lambda c, fn: fn(Y, key=lambda y: y["rate"][c])["label"]
    A["best"] = {"failed": best("failed", min), "positive": best("positive", max)}
    A["worst"] = {"failed": best("failed", max), "positive": best("positive", min)}
    A["targets"] = d.get("targets") or {}
    A["validation"] = validate(d, A)
    A["verdict"] = verdict(A)
    return A


def shape(r):
    """Describes a series of rates: direction, consistency and net change."""
    net = r[-1] - r[0]
    steps = [b - a for a, b in zip(r, r[1:])]
    if all(abs(s) < 1 for s in steps) and abs(net) < 1:
        kind = "stable"
    elif all(s > 0 for s in steps):
        kind = "rising every year"
    elif all(s < 0 for s in steps):
        kind = "falling every year"
    else:
        kind = "fluctuating"
    return {"kind": kind, "net": net, "steps": steps}


def verdict(A):
    f, p = A["trend"]["failed"], A["trend"]["positive"]
    if f["net"] <= -1 and p["net"] > -1:
        v = "improving"
    elif f["net"] >= 1:
        v = "deteriorating"
    elif abs(f["net"]) < 1 and abs(p["net"]) < 1:
        v = "stable"
    else:
        v = "mixed"
    q = ""
    if f["kind"] == "fluctuating":
        q = " but not consistently: the failure rate moved in both directions during the period"
    if len(f["steps"]) > 1 and v == "improving" and f["steps"][-1] > 0:
        q = ", although the most recent year reversed part of the gain"
    if len(f["steps"]) > 1 and v == "deteriorating" and f["steps"][-1] < 0:
        q = ", although the most recent year recovered part of the loss"
    return {"word": v, "qualifier": q}


def rate_kpi(value, target, lower_better):
    if value is None or target is None:
        return "Not Assessable"
    gap = (value - target) / target if lower_better else (target - value) / target
    if gap <= -0.20:
        return "Exceeds Target"
    if gap <= 0:
        return "Meets Target"
    if gap <= 0.20:
        return "Partially Meets Target"
    if gap <= 0.50:
        return "Below Target"
    return "Critical Attention Required"


# ---------------------------------------------------------------- findings engine
def findings(A, d):
    Y = A["years"]
    first, last = Y[0], Y[-1]
    prev = Y[-2]
    u = A["unit"]
    T = A["targets"]
    f_t, p_t, n_t = A["trend"]["failed"], A["trend"]["positive"], A["trend"]["neutral"]
    fc, pc, nc = A["cmp"]["failed"][-1], A["cmp"]["positive"][-1], A["cmp"]["neutral"][-1]
    span = f"{first['label']} to {last['label']}"
    S, W, G = [], [], []
    bench = T.get("failure_rate_max", PROVISIONAL["failure_rate_max"])
    bench_word = "approved target" if "failure_rate_max" in T else "provisional benchmark suggested in this report"

    def add(lst, key, title, evidence, analysis, impact, kpi):
        lst.append({"key": key, "title": title, "evidence": evidence, "analysis": analysis, "impact": impact, "kpi": kpi})

    # strengths
    if f_t["net"] <= -1:
        add(S, "S_FAIL_DOWN", "Failure rate is lower than at the start of the period",
            f"Failure rate moved from {pct(first['rate']['failed'])} ({num(first['count']['failed'])} of {num(first['n'])}) in {first['label']} "
            f"to {pct(last['rate']['failed'])} ({num(last['count']['failed'])} of {num(last['n'])}) in {last['label']}: {pp(fc['pp'])}, {rel(fc['rel'])} relative ({pval(fc['p'])}).",
            f"The reduction is {sig_word(fc['p'])} at the 5% level" + (", so it is unlikely to be sampling noise alone" if fc["p"] is not None and fc["p"] < ALPHA else ", so it could be within sampling variation")
            + ". It is consistent with awareness activity having an effect, but the data cannot attribute the change to a specific initiative.",
            "Fewer employees taking the unsafe action reduces the number of entry points a real phishing campaign would find.", "Failure Rate")
    if p_t["net"] >= 1:
        add(S, "S_POS_UP", "More employees show the expected secure behaviour",
            f"Positive rate moved from {pct(first['rate']['positive'])} to {pct(last['rate']['positive'])} over {span}: {pp(pc['pp'])}, {rel(pc['rel'])} relative ({pval(pc['p'])}).",
            f"The increase is {sig_word(pc['p'])}. A higher positive rate matters beyond the individual: each report gives the security team a chance to contain a real campaign.",
            "Earlier detection and containment of real phishing emails.", "Positive Rate")
    if f_t["kind"] == "falling every year" and len(Y) > 2:
        add(S, "S_CONSISTENT", "The reduction in failures is sustained, not a single-year effect",
            "Failure rate by year: " + ", ".join(f"{y['label']} {pct(y['rate']['failed'])}" for y in Y) + f". Trend test across all years: {pval(f_t['p'])}.",
            "A fall in every year is harder to explain by one easy campaign or a one-off event than a single drop would be.",
            "Indicates the improvement is more likely to persist if the programme is maintained.", "Failure Rate")
    if n_t["net"] <= -1 and p_t["net"] >= 1:
        add(S, "S_NEUTRAL_TO_POS", "Passive behaviour is converting into active reporting",
            f"Neutral rate {pp(nc['pp'])} and positive rate {pp(pc['pp'])} over {span}.",
            "The two movements are in opposite directions, which is the pattern expected when employees who used to ignore the email now report it. "
            "Individual-level data would be needed to confirm that the same people changed behaviour.",
            "A larger reporting population shortens the time to detect real attacks.", "Positive Rate; Neutral Rate")
    if last["rate"]["failed"] <= bench:
        add(S, "S_LOW_FAIL", f"Latest failure rate is within the {bench_word}",
            f"{last['label']} failure rate {pct(last['rate']['failed'])} against {pct(bench)}.",
            "The residual failure population is small relative to the tested group.", "Lower residual human-risk exposure.", "Failure Rate")
    if last["coverage"] is not None and last["coverage"] >= T.get("coverage_min", PROVISIONAL["coverage_min"]):
        add(S, "S_COVERAGE", "Testing reaches almost the whole population",
            f"{last['label']} coverage {pct(last['coverage'])} ({num(last['src']['tested_employees'])} of {num(last['src']['population'])} employees).",
            "High coverage means the rates describe the organization, not a subset.", "Results can be relied on for organization-wide decisions.", "Testing Coverage")

    # weaknesses
    if last["rate"]["failed"] > bench:
        lo, hi = last["ci"]["failed"]
        add(W, "W_FAIL_PERSIST", "A material share of employees still fails the simulation",
            f"{last['label']} failure rate {pct(last['rate']['failed'])} (95% CI {pct(lo)} to {pct(hi)}): {num(last['count']['failed'])} of {num(last['n'])} {u}, "
            f"against the {bench_word} of {pct(bench)}.",
            "Despite any improvement elsewhere, the remaining failure rate indicates that a real campaign sent to the same group would be expected to obtain "
            "some unsafe actions. An attacker needs only one.", "Credential compromise, unauthorized access, malware or ransomware delivery.", "Failure Rate")
    if f_t["net"] >= 1 or (len(Y) > 2 and f_t["steps"][-1] >= 1):
        lc = A["cmp"]["failed"][len(Y) - 2]
        add(W, "W_FAIL_UP", "Failure rate has risen" + (" in the most recent year" if f_t["net"] < 1 else " over the period"),
            f"{prev['label']} to {last['label']}: {pct(prev['rate']['failed'])} to {pct(last['rate']['failed'])} ({pp(lc['pp'])}, {rel(lc['rel'])} relative, {pval(lc['p'])}). "
            f"Whole period: {pp(fc['pp'])}.",
            f"The latest movement is {sig_word(lc['p'])}. An increase can reflect weaker awareness, but equally harder templates, new joiners or a wider tested group; "
            "the supplied data does not separate these.", "Rising susceptibility increases the likelihood that a real campaign succeeds.", "Failure Rate")
    if p_t["net"] <= -1 or (len(Y) > 2 and p_t["steps"][-1] <= -1):
        lc = A["cmp"]["positive"][len(Y) - 2]
        add(W, "W_POS_DOWN", "Fewer employees are showing the expected secure behaviour",
            f"{prev['label']} to {last['label']}: positive rate {pct(prev['rate']['positive'])} to {pct(last['rate']['positive'])} ({pp(lc['pp'])}, {pval(lc['p'])}). Whole period: {pp(pc['pp'])}.",
            f"The latest movement is {sig_word(lc['p'])}. A falling positive rate means fewer early warnings reach the security team even if the failure rate is unchanged.",
            "Slower detection of real phishing and business email compromise attempts.", "Positive Rate")
    if last["rate"]["neutral"] >= 30 or last["rate"]["neutral"] >= last["rate"]["positive"]:
        add(W, "W_NEUTRAL_HIGH", "A large neutral group leaves behaviour unmeasured",
            f"{last['label']} neutral rate {pct(last['rate']['neutral'])} ({num(last['count']['neutral'])} {u}) against a positive rate of {pct(last['rate']['positive'])}.",
            "A neutral result is not evidence of resistance: it can mean the email was recognised and ignored, never opened, filtered, or received while the employee was away. "
            "These employees did not fail, but they also did not report, so the organization's detection capability is weaker than the failure rate alone suggests.",
            "Real phishing emails may sit unreported in mailboxes; attacks are detected later.", "Neutral Rate; Positive Rate")
    if len(Y) > 2 and "fluctuating" in (f_t["kind"], p_t["kind"]):
        add(W, "W_INCONSISTENT", "Performance is not consistent from year to year",
            "Failure rate: " + ", ".join(f"{y['label']} {pct(y['rate']['failed'])}" for y in Y) + ". Positive rate: " + ", ".join(f"{y['label']} {pct(y['rate']['positive'])}" for y in Y) + ".",
            "Movement in both directions suggests results depend on year-specific factors (template difficulty, timing, training cycle) more than on a steadily improving baseline.",
            "Gains may be temporary; a single good year should not be read as a durable control.", "Failure Rate; Positive Rate")
    if last["cred"]:
        share = last["cred"] / last["count"]["failed"] * 100 if last["count"]["failed"] else None
        add(W, "W_CRED", "Some failures went as far as submitting credentials or data",
            f"{last['label']}: {num(last['cred'])} recorded under credential/data submission ({pct(last['cred'] / last['n'] * 100)} of all {u}"
            + (f", {pct(share)} of failures" if share is not None else "") + ").",
            "Submitting credentials is the most consequential simulated behaviour because in a real attack it hands over working access, not just a click.",
            "Account takeover, business email compromise, lateral movement.", "Failure Rate (credential submission)")
    cov_min = T.get("coverage_min", PROVISIONAL["coverage_min"])
    if last["coverage"] is not None and last["coverage"] < cov_min:
        add(W, "W_COVERAGE", "Part of the workforce is not being tested",
            f"{last['label']} coverage {pct(last['coverage'])}: {num(last['src']['population'] - last['src']['tested_employees'])} employees untested.",
            "Untested employees have unknown susceptibility; the reported rates describe only those who were tested.",
            "Unmeasured exposure, possibly concentrated in particular groups.", "Testing Coverage")
    if any(s == "warn" and ("Denominator" in c or "Same population" in c or "definitions" in c or "methodology" in c) for s, c, _ in A["validation"]):
        add(W, "W_COMPARABILITY", "Year-over-year comparability is limited",
            " ".join(r for s, c, r in A["validation"] if s == "warn" and ("Denominator" in c or "Same population" in c or "definitions" in c or "methodology" in c)),
            "Where the tested group or the method changed, part of any movement in the rates may be an artefact of measurement and not a change in behaviour.",
            "Management could over- or under-state progress.", "All KPIs")

    # gaps: confirmed = visible in the supplied material itself; potential = needs evidence
    have_fb = any(y["src"].get("failed_breakdown") for y in Y)
    have_rep = any(y["repeat"] is not None for y in Y)
    have_cov = any(y["coverage"] is not None for y in Y)
    have_camp = all(y["src"].get("campaigns") is not None for y in Y)
    seg = bool(d.get("segments_available"))

    def gap(key, area, status, basis, needs):
        G.append({"key": key, "area": area, "status": status, "basis": basis, "needs": needs})

    if not T:
        gap("G_TARGETS", "Management oversight and KPI monitoring", "Confirmed (in supplied material)",
            "No approved KPI targets or thresholds were supplied, so performance cannot be formally rated against an agreed standard.",
            "Confirm whether targets exist elsewhere (policy, awareness plan, committee minutes).")
    if not have_rep:
        gap("G_REPEAT", "Repeat-offender monitoring", "Confirmed (in supplied material)",
            "The data does not identify employees who failed more than once, within a year or across years.",
            "Employee-level results across campaigns.")
    if not have_fb:
        gap("G_BREAKDOWN", "Training effectiveness measurement", "Confirmed (in supplied material)",
            "Failed results are not broken down by behaviour (link click, attachment open, credential submission), so severity of failure is not measured.",
            "Platform export with the action taken per recipient.")
    if not seg:
        gap("G_SEGMENT", "Targeted awareness campaigns", "Confirmed (in supplied material)",
            "Results are not segmented by department, role, location or tenure; high-risk groups cannot be identified from this data.",
            "Results joined to an HR attribute file.")
    if not have_cov:
        gap("G_COVERAGE", "Phishing simulation coverage", "Confirmed (in supplied material)",
            "Total employee population was not supplied, so testing coverage cannot be calculated.",
            "Headcount per year from HR.")
    if not have_camp:
        gap("G_FREQ", "Phishing simulation frequency", "Potential (needs evidence)",
            "Number of campaigns per year is not stated. Infrequent testing would limit both measurement and reinforcement.",
            "Campaign calendar for each year, with template and difficulty.")
    if any(w["key"] in ("W_FAIL_PERSIST", "W_FAIL_UP") for w in W):
        gap("G_TRAINING", "Security awareness training", "Potential (needs evidence)",
            "A persistent or rising failure rate is consistent with training that is not changing behaviour for part of the workforce, but the data does not show "
            "who was trained, when, or whether failers received follow-up.", "Training completion records and post-training results for employees who failed.")
    if any(w["key"] in ("W_NEUTRAL_HIGH", "W_POS_DOWN") for w in W):
        gap("G_REPORTING", "Employee reporting mechanism", "Potential (needs evidence)",
            "A large neutral group or a falling positive rate is consistent with a reporting route that is unknown, inconvenient or gives no feedback. "
            "The data does not show whether a report button exists or how reports are acknowledged.", "Reporting procedure, tooling in the mail client, time-to-report data, feedback practice.")
    gap("G_DIFFICULTY", "Simulation design", "Potential (needs evidence)",
        "Template difficulty is not recorded. Without it, a lower failure rate cannot be distinguished from easier emails.",
        "Difficulty rating (for example NIST Phish Scale) per template per year.")
    return S, W, G


ROOT = {
    "W_FAIL_PERSIST": ("Training is general and not targeted at those who fail; no consequence or coaching follows a failure; some templates exploit work-relevant pretexts employees find credible.",
                       "No evidence of targeted follow-up for failers", "Training records and re-test results for employees who failed"),
    "W_FAIL_UP": ("Harder or more relevant templates in the latest year; new joiners not yet trained; reduced training or campaign cadence; a wider tested group.",
                  "Change in difficulty, cohort and cadence is not recorded", "Template difficulty, joiner dates, campaign calendar, cohort list per year"),
    "W_POS_DOWN": ("Reporting route changed or is less visible; no feedback to reporters; awareness messaging focused on 'do not click' and not on 'report'.",
                   "Reporting behaviour is not actively reinforced", "Report-button telemetry, communications sent, feedback practice"),
    "W_NEUTRAL_HIGH": ("Employees recognise the email but see deleting it as sufficient; reporting route unknown or inconvenient; emails not opened or filtered; absences during the campaign.",
                       "Neutral outcomes are not analysed further (opened vs unopened)", "Open/delivery data per recipient; survey of non-reporters"),
    "W_INCONSISTENT": ("Template difficulty and timing vary between years; training delivered in bursts; staff turnover.",
                       "No control for difficulty or timing between campaigns", "Difficulty rating and send dates per campaign; turnover data"),
    "W_CRED": ("Convincing credential-harvesting pages; employees not checking the address bar; habituation to frequent sign-in prompts.",
               "Credential submitters are not handled as a distinct, higher-risk group", "List of submitters, their roles and access level, MFA enrolment status"),
    "W_COVERAGE": ("Exclusion lists, shared or inactive mailboxes, contractors or new joiners outside scope.",
                   "Scope of simulation does not match the workforce", "Scope definition and exclusion list compared with HR headcount"),
    "W_COMPARABILITY": ("Scope, cohort or method changed without being documented alongside the results.",
                        "No fixed measurement methodology", "Methodology note per year: cohort, campaigns, templates, definitions"),
}


def recommendations(A, S, W, G):
    wk = {w["key"] for w in W}
    gk = {g["key"] for g in G}
    Y = A["years"]
    last = Y[-1]
    fr, prt = last["rate"]["failed"], last["rate"]["positive"]
    bench = A["targets"].get("failure_rate_max", PROVISIONAL["failure_rate_max"])
    mid = max(bench, fr - (fr - bench) / 2) if fr > bench else fr
    R = []

    def rec(cond, phase, text, addr, prio, outcome, kpi, when, owner, effort):
        if cond:
            R.append({"id": f"R{len(R) + 1}", "phase": phase, "text": text, "addr": addr, "prio": prio, "outcome": outcome,
                      "kpi": kpi, "when": when, "owner": owner, "effort": effort})

    high_fail = bool(wk & {"W_FAIL_PERSIST", "W_FAIL_UP"})
    rec("G_TARGETS" in gk, "Short", "Define and approve KPI targets and escalation thresholds for failure rate, positive (report) rate and testing coverage, using this report's figures as the baseline.",
        "No approved KPI targets", "High", "Performance can be rated formally and deviations escalated.", "Targets approved and minuted", "Month 1-2", "CISO / Risk Committee", "Low")
    rec(high_fail, "Short", f"Assign targeted remedial training to every employee who failed in {last['label']} ({num(last['count']['failed'])} {A['unit']}) and re-test that group within 60 days.",
        "Persistent or rising failure rate", "High", "Failure rate in the re-tested group lower than their original result.",
        "Failure rate of the remediated group at re-test; completion rate of remedial training", "Month 1-3", "Security Awareness Lead", "Medium")
    rec("W_CRED" in wk, "Short", f"Treat the {num(last['cred'])} credential/data submitters in {last['label']} as a priority group: one-to-one coaching and confirmation that multi-factor authentication is enforced on their accounts.",
        "Credential submission", "High", "Credential submission count falls at the next campaign; MFA confirmed for the group.",
        "Credential submission rate; MFA enrolment in the group", "Month 1-2", "Security Awareness Lead / IAM", "Low")
    rec(bool(wk & {"W_NEUTRAL_HIGH", "W_POS_DOWN"}), "Short", "Relaunch the reporting route: one-click report button in the mail client, a short 'see it, report it' campaign, and an automatic thank-you to every reporter.",
        "High neutral rate / falling positive rate", "High", f"Positive rate rises from the {last['label']} baseline of {pct(prt)}; neutral rate falls correspondingly.",
        "Positive (report) rate; neutral rate", "Month 1-3", "Security Awareness Lead / Messaging team", "Low")
    rec("G_BREAKDOWN" in gk or "G_REPEAT" in gk, "Short", "Change the data capture for future campaigns: record per recipient the action taken (reported, opened, clicked, submitted), the time to report, and a stable employee identifier.",
        "Failure severity and repeat failure not measured", "High", "Severity-weighted and employee-level analysis becomes possible from the next campaign.",
        "Share of campaigns with complete action-level data (aim: all)", "Month 1-3", "Security Awareness Lead", "Low")
    rec(True, "Medium", "Introduce repeat-offender monitoring with a defined ladder: second failure triggers coaching, third triggers line-manager involvement.",
        "Repeat-offender monitoring gap", "High" if high_fail else "Medium", "Repeat failures identified and reduced campaign on campaign.",
        "Repeat failure rate (employees failing 2+ campaigns in 12 months)", "Month 3-6", "Security Awareness Lead / HR", "Medium")
    rec("G_SEGMENT" in gk, "Medium", "Segment results by department, role, location and tenure, and run targeted campaigns for the three highest-failure segments.",
        "No segmentation; untargeted awareness", "Medium", "High-risk groups identified; their failure rate converges toward the organization average.",
        "Failure rate by segment; gap between worst segment and average", "Month 3-6", "Security Awareness Lead / HR", "Medium")
    rec(True, "Medium", "Rate every simulation template for difficulty and run a planned mix (easy, moderate, hard) at a fixed cadence, at least quarterly, so results are comparable between periods.",
        "Difficulty not recorded; inconsistent results", "Medium", "Movements in the failure rate can be read as behaviour change, not template change.",
        "Campaigns per year; failure rate by difficulty tier", "Month 3-6", "Security Awareness Lead", "Medium")
    rec("W_COVERAGE" in wk or "G_COVERAGE" in gk, "Medium", "Reconcile the simulation scope with HR headcount each campaign and bring excluded groups into scope or document the reason.",
        "Coverage gap or coverage not measurable", "Medium", "Testing coverage known and reported for every campaign.", "Testing coverage (%)", "Month 3-6", "Security Awareness Lead / HR", "Low")
    rec(fr > bench, "Long", f"Set a 12-month reduction path for the failure rate from {pct(fr)} to no more than {pct(mid)} as an interim milestone (halfway to {pct(bench)}), subject to management approval of the target.",
        "Persistent failure rate", "High", "Measurable, time-bound reduction in human-risk exposure.", "Failure Rate (%), reported quarterly", "Month 6-12", "CISO", "High")
    rec(True, "Long", "Report the phishing KPIs quarterly to the risk committee on a standing dashboard: failure, positive, neutral, credential submission, repeat failure, time to report, coverage.",
        "Management oversight gap", "Medium", "Continuous monitoring replaces the annual snapshot; adverse movements are seen within a quarter.",
        "Quarterly reports delivered (4 of 4)", "Month 6-12", "CISO / GRC", "Low")
    rec(True, "Long", "Move from simulation-only measurement to human-risk management: correlate simulation results with real reported phishing, incident data and access level, and verify technical safeguards (MFA, mail filtering) for the highest-risk groups.",
        "KPI set does not fully measure phishing resilience", "Medium", "Risk decisions based on behaviour and exposure together, not on click rate alone.",
        "Real phishing reports per month; share of high-risk users covered by MFA", "Month 6-12", "CISO / SOC", "High")
    rec("W_COMPARABILITY" in wk or True, "Long", "Document a fixed measurement methodology (cohort definition, category definitions, denominators, exclusions) and repeat this assessment annually against it.",
        "Comparability limitations", "Low" if "W_COMPARABILITY" not in wk else "Medium", "Future year-over-year comparisons are valid without caveats.",
        "Methodology document approved; annual assessment completed", "Month 6-12", "GRC / Internal Audit", "Low")
    return R


def scorecard(A):
    Y, T = A["years"], A["targets"]
    last = Y[-1]
    rows = []

    def row(name, value, key, lower, trend_key=None, note=""):
        approved = T.get(key)
        prov = PROVISIONAL.get(key)
        formal = rate_kpi(value, approved, lower)
        provisional = rate_kpi(value, prov, lower) if approved is None and prov is not None else None
        t = A["trend"].get(trend_key) if trend_key else None
        if t:
            good = (t["net"] < 0) == lower
            direction = "Stable" if abs(t["net"]) < 1 else ("Improving" if good else "Deteriorating")
            if trend_key == "neutral" and abs(t["net"]) >= 1:
                direction = "Falling" if t["net"] < 0 else "Rising"
            direction += f" ({pp(t['net'])})"
        else:
            direction = "n/a"
        rows.append({"kpi": name, "value": value, "approved": approved, "prov": prov, "formal": formal, "provisional": provisional,
                     "lower": lower, "direction": direction, "note": note})

    row("Failure Rate", last["rate"]["failed"], "failure_rate_max", True, "failed")
    row("Positive Rate", last["rate"]["positive"], "positive_rate_min", False, "positive")
    row("Neutral Rate", last["rate"]["neutral"], "neutral_rate_max", True, "neutral", "Residual of the other categories; a target is only meaningful once neutral is defined precisely.")
    row("Overall Pass Rate", last["pass"], "pass_rate_min", False, None,
        "" if A["pass_def"] else "The source does not define which outcomes count as a pass, so no pass rate is calculated.")
    row("Testing Coverage", last["coverage"], "coverage_min", False, None, "" if last["coverage"] is not None else "Population not supplied.")
    return rows


# ---------------------------------------------------------------- SVG charts
W_, H_ = 720, 330
ML, MR, MT, MB = 56, 24, 18, 44


def nice_top(v, floor=10):
    v = max(v, floor)
    for step in (5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 50000, 100000, 500000, 1000000):
        if v <= step * 5:
            return math.ceil(v / step) * step, step
    return v, v / 5


def axes(top, step, unit, bottom=0.0):
    out = []
    v = bottom
    while v <= top + 1e-9:
        y = MT + (H_ - MT - MB) * (1 - (v - bottom) / (top - bottom))
        cls = "zero" if abs(v) < 1e-9 else "grid"
        out.append(f'<line class="{cls}" x1="{ML}" x2="{W_ - MR}" y1="{y:.1f}" y2="{y:.1f}"/>')
        lab = f"{v:,.0f}{unit}"
        out.append(f'<text class="tick" x="{ML - 8}" y="{y + 4:.1f}" text-anchor="end">{lab}</text>')
        v += step
    return "".join(out)


def ymap(v, top, bottom=0.0):
    return MT + (H_ - MT - MB) * (1 - (v - bottom) / (top - bottom))


def svg(body, label, h=H_):
    return f'<svg viewBox="0 0 {W_} {h}" role="img" aria-label="{esc(label)}">{body}</svg>'


def legend(cats=CATS):
    return '<div class="legend">' + "".join(f'<span><i class="sw bg-{c}"></i>{CAT_LABEL[c]}</span>' for c in cats) + "</div>"


def chart_trend(A):
    Y = A["years"]
    top, step = nice_top(max(y["rate"][c] for y in Y for c in CATS), 10)
    top = min(top, 100) if top >= 100 else top
    xs = [ML + 50 + i * (W_ - ML - MR - 100) / (len(Y) - 1) for i in range(len(Y))]
    b = axes(top, step, "%")
    for i, y in enumerate(Y):
        b += f'<text class="tick" x="{xs[i]:.1f}" y="{H_ - MB + 20}" text-anchor="middle">{esc(y["label"])}</text>'
    for c in CATS:
        pts = " ".join(f"{xs[i]:.1f},{ymap(y['rate'][c], top):.1f}" for i, y in enumerate(Y))
        b += f'<polyline class="ln st-{c}" points="{pts}"/>'
    for i, y in enumerate(Y):
        order = sorted(CATS, key=lambda c: -y["rate"][c])
        ys = [ymap(y["rate"][c], top) for c in order]
        for k, c in enumerate(order):
            py, lx, anchor = ys[k], xs[i], "middle"
            if k == 0:
                ly = py - 10
            elif k == len(order) - 1:
                ly = py + 20
            elif py - ys[k - 1] >= 30:
                ly = py - 10
            elif ys[k + 1] - py >= 30:
                ly = py + 20
            else:  # squeezed between two lines: label beside the point, toward the inside of the plot
                ly = py + 4
                lx, anchor = (xs[i] + 12, "start") if i < len(Y) - 1 else (xs[i] - 12, "end")
            b += (f'<circle class="pt fl-{c}" cx="{xs[i]:.1f}" cy="{py:.1f}" r="5"><title>{CAT_LABEL[c]} rate, {esc(y["label"])}: {pct(y["rate"][c])} '
                  f'({num(y["count"][c])} of {num(y["n"])})</title></circle>'
                  f'<text class="val" x="{lx:.1f}" y="{ly:.1f}" text-anchor="{anchor}">{pct(y["rate"][c])}</text>')
    return legend() + svg(b, "Positive, neutral and failed rate by year, in percent")


def chart_counts(A):
    Y = A["years"]
    top, step = nice_top(max(y["count"][c] for y in Y for c in CATS), 5)
    gw = (W_ - ML - MR) / len(Y)
    bw = min(46, gw / 4.2)
    b = axes(top, step, "")
    for i, y in enumerate(Y):
        cx = ML + gw * (i + 0.5)
        b += f'<text class="tick" x="{cx:.1f}" y="{H_ - MB + 20}" text-anchor="middle">{esc(y["label"])} (n = {num(y["n"])})</text>'
        for j, c in enumerate(CATS):
            x = cx + (j - 1.5) * (bw + 2) + 1
            yy = ymap(y["count"][c], top)
            hh = H_ - MB - yy
            b += (f'<path class="fl-{c}" d="{bar_path(x, yy, bw, hh)}"><title>{CAT_LABEL[c]}, {esc(y["label"])}: {num(y["count"][c])} '
                  f'({pct(y["rate"][c])})</title></path>'
                  f'<text class="val" x="{x + bw / 2:.1f}" y="{yy - 6:.1f}" text-anchor="middle">{num(y["count"][c])}</text>')
    return legend() + svg(b, "Number of positive, neutral and failed results by year (counts)")


def bar_path(x, y, w, h, up=True, r=4):
    r = min(r, w / 2, abs(h))
    if h <= 0:
        return f"M{x:.1f},{y:.1f}h{w:.1f}"
    if up:
        return f"M{x:.1f},{y + h:.1f}V{y + r:.1f}q0,{-r} {r},{-r}H{x + w - r:.1f}q{r},0 {r},{r}V{y + h:.1f}Z"
    return f"M{x:.1f},{y:.1f}V{y + h - r:.1f}q0,{r} {r},{r}H{x + w - r:.1f}q{r},0 {r},{-r}V{y:.1f}Z"


def chart_yoy(A):
    pairs = A["cmp"]["failed"]
    vals = [r["pp"] for c in CATS for r in A["cmp"][c]]
    m = max(abs(v) for v in vals)
    top, step = nice_top(m, 5)
    gw = (W_ - ML - MR) / len(pairs)
    bw = min(46, gw / 4.2)
    b = axes(top, step, " pp", -top)
    zero = ymap(0, top, -top)
    for i, pr in enumerate(pairs):
        cx = ML + gw * (i + 0.5)
        lab = f'{pr["from"]} to {pr["to"]}' + (" (whole period)" if pr["span"] else "")
        b += f'<text class="tick" x="{cx:.1f}" y="{H_ - MB + 20}" text-anchor="middle">{esc(lab)}</text>'
        for j, c in enumerate(CATS):
            r = A["cmp"][c][i]
            x = cx + (j - 1.5) * (bw + 2) + 1
            yy = ymap(r["pp"], top, -top)
            if r["pp"] >= 0:
                path, ly = bar_path(x, yy, bw, zero - yy), yy - 6
            else:
                path, ly = bar_path(x, zero, bw, yy - zero, up=False), yy + 15
            b += (f'<path class="fl-{c}" d="{path}"><title>{CAT_LABEL[c]} rate, {esc(r["from"])} to {esc(r["to"])}: {pp(r["pp"])} '
                  f'(relative {rel(r["rel"])})</title></path><text class="val" x="{x + bw / 2:.1f}" y="{ly:.1f}" text-anchor="middle">{r["pp"]:+.1f}</text>')
    return legend() + svg(b, "Change in each rate between years, in percentage points")


def chart_dist(A):
    Y = A["years"]
    others = sorted({k for y in Y for k in y["other"]})
    rh, gap = 40, 20
    h = MT + len(Y) * (rh + gap) + 30
    x0, x1 = 70, W_ - MR
    b = ""
    for v in (0, 25, 50, 75, 100):
        x = x0 + (x1 - x0) * v / 100
        b += f'<line class="grid" x1="{x:.1f}" x2="{x:.1f}" y1="{MT}" y2="{h - 28}"/><text class="tick" x="{x:.1f}" y="{h - 10}" text-anchor="middle">{v}%</text>'
    for i, y in enumerate(Y):
        yy = MT + i * (rh + gap) + 4
        b += f'<text class="tick" x="{x0 - 10}" y="{yy + rh / 2 + 4:.1f}" text-anchor="end">{esc(y["label"])}</text>'
        x = x0
        segs = [(c, CAT_LABEL[c], y["rate"][c], y["count"][c]) for c in CATS] + [("other", k, y["other_rate"].get(k, 0), y["other"].get(k, 0)) for k in others]
        for c, name, r, k in segs:
            w = (x1 - x0) * r / 100
            if w > 0:
                b += f'<rect class="fl-{c}" x="{x + 1:.1f}" y="{yy}" width="{max(w - 2, 0.5):.1f}" height="{rh}" rx="3"><title>{esc(name)}, {esc(y["label"])}: {pct(r)} ({num(k)})</title></rect>'
                if w > 46:
                    b += f'<text class="inbar" x="{x + w / 2:.1f}" y="{yy + rh / 2 + 4:.1f}" text-anchor="middle">{pct(r)}</text>'
            x += w
    lg = legend()
    if others:
        lg = lg[:-6] + '<span><i class="sw bg-other"></i>Other: ' + esc(", ".join(others)) + "</span></div>"
    return lg + svg(b, "Share of each result category by year, each bar totals 100 percent", h)


def chart_failure(A):
    Y = A["years"]
    top, step = nice_top(max(y["ci"]["failed"][1] for y in Y), 5)
    xs = [ML + 80 + i * (W_ - ML - MR - 160) / (len(Y) - 1) for i in range(len(Y))]
    b = axes(top, step, "%")
    pts = " ".join(f"{xs[i]:.1f},{ymap(y['rate']['failed'], top):.1f}" for i, y in enumerate(Y))
    b += f'<polyline class="ln st-failed" points="{pts}"/>'
    for i, y in enumerate(Y):
        lo, hi = y["ci"]["failed"]
        py = ymap(y["rate"]["failed"], top)
        b += (f'<line class="err" x1="{xs[i]:.1f}" x2="{xs[i]:.1f}" y1="{ymap(hi, top):.1f}" y2="{ymap(lo, top):.1f}"/>'
              f'<line class="err" x1="{xs[i] - 7:.1f}" x2="{xs[i] + 7:.1f}" y1="{ymap(hi, top):.1f}" y2="{ymap(hi, top):.1f}"/>'
              f'<line class="err" x1="{xs[i] - 7:.1f}" x2="{xs[i] + 7:.1f}" y1="{ymap(lo, top):.1f}" y2="{ymap(lo, top):.1f}"/>'
              f'<circle class="pt fl-failed" cx="{xs[i]:.1f}" cy="{py:.1f}" r="5"><title>Failure rate, {esc(y["label"])}: {pct(y["rate"]["failed"])} '
              f'(95% CI {pct(lo)} to {pct(hi)}; {num(y["count"]["failed"])} of {num(y["n"])})</title></circle>'
              f'<text class="val" x="{xs[i] + 12:.1f}" y="{py - 8:.1f}">{pct(y["rate"]["failed"])}</text>'
              f'<text class="tick" x="{xs[i]:.1f}" y="{H_ - MB + 20}" text-anchor="middle">{esc(y["label"])}</text>')
    return svg(b, "Failure rate by year with 95 percent confidence intervals")


# ---------------------------------------------------------------- HTML
def table(head, rows, cls=""):
    th = "".join(f"<th>{h}</th>" for h in head)
    tr = "".join("<tr>" + "".join(f"<td>{c}</td>" for c in r) + "</tr>" for r in rows)
    return f'<div class="tw"><table class="{cls}"><thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table></div>'


CHIP = {"Exceeds Target": "good", "Meets Target": "good", "Partially Meets Target": "warn", "Below Target": "bad",
        "Critical Attention Required": "crit", "Not Assessable": "na"}
ICON = {"good": "&#10003;", "warn": "&#9650;", "bad": "&#9660;", "crit": "&#10006;", "na": "&#8211;", "ok": "&#10003;", "note": "i", "error": "&#10006;"}


def chip(text, kind=None):
    kind = kind or CHIP.get(text, "na")
    return f'<span class="chip c-{kind}"><b>{ICON.get(kind, "")}</b> {esc(text)}</span>'


def oeari(f, rec_text):
    return (f'<div class="finding"><h4>{esc(f["title"])}</h4><dl>'
            f'<dt>Evidence</dt><dd>{esc(f["evidence"])}</dd><dt>Analysis</dt><dd>{esc(f["analysis"])}</dd>'
            f'<dt>Risk / impact</dt><dd>{esc(f["impact"])}</dd>'
            + (f'<dt>Recommendation</dt><dd>{esc(rec_text)}</dd>' if rec_text else "")
            + f'<dt>KPI affected</dt><dd>{esc(f["kpi"])}</dd></dl></div>')


def build(d, A):
    Y = A["years"]
    first, last = Y[0], Y[-1]
    u, org = A["unit"], A["org"]
    S, Wk, G = findings(A, d)
    R = recommendations(A, S, Wk, G)
    SC = scorecard(A)
    defs = d.get("definitions") or {}
    notes = {str(k): v for k, v in (d.get("assessor_notes") or {}).items()}
    V = A["verdict"]
    span = f"{first['label']} to {last['label']}"
    fc, pc, nc = A["cmp"]["failed"][-1], A["cmp"]["positive"][-1], A["cmp"]["neutral"][-1]
    have_targets = bool(A["targets"])
    sec = []

    def section(n, title, body):
        extra = f'<div class="note"><b>Assessor note.</b> {esc(notes[str(n)])}</div>' if str(n) in notes else ""
        sec.append(f'<section id="s{n}"><h2><span>{n}</span>{esc(title)}</h2>{body}{extra}</section>')

    def rec_for(text_part):
        return next((f'{r["id"]}: {r["text"]}' for r in R if text_part.lower() in r["addr"].lower()), "")

    REC_MAP = {"W_FAIL_PERSIST": "persistent", "W_FAIL_UP": "rising failure", "W_POS_DOWN": "falling positive", "W_NEUTRAL_HIGH": "neutral",
               "W_INCONSISTENT": "inconsistent", "W_CRED": "credential", "W_COVERAGE": "coverage", "W_COMPARABILITY": "comparab"}

    top_w = Wk[0] if Wk else None
    top_s = S[0] if S else None
    confirmed = [g for g in G if g["status"].startswith("Confirmed")]
    crit_gap = next((g for g in G if g["key"] == "G_TARGETS"), None) or (confirmed[0] if confirmed else (G[0] if G else None))
    if top_w and top_w["key"] in ("W_FAIL_PERSIST", "W_FAIL_UP", "W_CRED"):
        crit_gap = next((g for g in G if g["key"] in ("G_REPEAT", "G_TRAINING")), crit_gap)
    prio = [r for r in R if r["prio"] == "High"][:3] or R[:3]

    # 1 executive summary
    tiles = "".join(
        f'<div class="tile"><small>{CAT_LABEL[c]} rate, {esc(last["label"])}</small><b>{pct(last["rate"][c])}</b>'
        f'<span>{pp(A["cmp"][c][-1]["pp"])} since {esc(first["label"])}</span></div>' for c in CATS)
    tiles += f'<div class="tile"><small>Valid outcomes, {esc(last["label"])}</small><b>{num(last["n"])}</b><span>{esc(u)}</span></div>'
    body = f'<div class="tiles">{tiles}</div>'
    body += (f"<p><b>Overall direction.</b> Over {esc(span)}, {esc(org)}'s phishing resilience is <b>{V['word']}</b>{esc(V['qualifier'])}. "
             f"The failure rate moved from {pct(first['rate']['failed'])} to {pct(last['rate']['failed'])} ({pp(fc['pp'])}; {rel(fc['rel'])} relative; {pval(fc['p'])}), "
             f"the positive rate from {pct(first['rate']['positive'])} to {pct(last['rate']['positive'])} ({pp(pc['pp'])}), "
             f"and the neutral rate from {pct(first['rate']['neutral'])} to {pct(last['rate']['neutral'])} ({pp(nc['pp'])}).</p>")
    if top_s:
        body += f"<p><b>Main strength.</b> {esc(top_s['title'])}. {esc(top_s['evidence'])}</p>"
    if top_w:
        body += f"<p><b>Main concern.</b> {esc(top_w['title'])}. {esc(top_w['evidence'])}</p>"
    if crit_gap:
        body += f"<p><b>Gap needing management attention.</b> {esc(crit_gap['area'])}: {esc(crit_gap['basis'])}</p>"
    body += "<p><b>Priorities for the next 12 months.</b></p><ol>" + "".join(f"<li>{esc(r['text'])}</li>" for r in prio) + "</ol>"
    warn_n = sum(1 for s, _, _ in A["validation"] if s in ("warn", "error"))
    body += (f"<p><b>Reliance.</b> {warn_n} data-quality point(s) limit how far the comparison can be relied on; they are listed in section 4. "
             + ("" if have_targets else "No approved KPI targets were supplied, so formal ratings are 'Not Assessable' and provisional benchmarks are offered for management to consider. ")
             + "A simulation failure shows susceptibility under test conditions; it is not evidence that a security incident occurred.</p>")
    section(1, "Executive Summary", body)

    # 2 scope
    section(2, "Assessment Scope and Objectives",
            f"<p>This assessment covers the phishing email simulation results of {esc(org)} for {len(Y)} consecutive periods ({esc(', '.join(y['label'] for y in Y))}). "
            "It compares the periods with each other and does not treat each year in isolation.</p>"
            "<ul><li>Determine overall phishing awareness performance and whether susceptibility is improving or deteriorating.</li>"
            "<li>Measure the year-over-year movement of each indicator in percentage points and in relative terms.</li>"
            "<li>Assess the effectiveness of awareness activity as far as the data allows.</li>"
            "<li>Identify strengths, weaknesses, control gaps and improvement opportunities, separating confirmed from potential gaps.</li>"
            "<li>Rate KPI performance and state the direction of human-risk exposure.</li></ul>"
            "<p><b>Out of scope:</b> technical email controls, real incident data and individual employee performance, unless supplied in the source data.</p>")

    # 3 sources + method
    srcs = d.get("sources") or []
    dl = "".join(f"<dt>{CAT_LABEL[c]}</dt><dd>{esc(defs.get(c) or 'Definition not supplied by the source. The category label is used as given; its exact meaning is unverified.')}</dd>" for c in CATS)
    others = sorted({k for y in Y for k in y["other"]})
    for k in others:
        dl += f"<dt>{esc(k)} (additional source category)</dt><dd>{esc((defs.get('other') or {}).get(k, 'Kept as a separate category and included in the denominator; not merged with Positive, Neutral or Failed.'))}</dd>"
    section(3, "Data Sources and Assessment Methodology",
            "<h3>Sources</h3>" + ("<ul>" + "".join(f"<li>{esc(s)}</li>" for s in srcs) + "</ul>" if srcs else "<p>Source files were not listed in the input.</p>")
            + f"<h3>Result categories as defined by the source</h3><dl class='defs'>{dl}</dl>"
            "<h3>Method</h3><ol><li>Counts were taken from the source and reconciled to reported totals where available (section 4).</li>"
            f"<li>Rates use the validated denominator: all valid test outcomes in the year ({esc(u)}).</li>"
            "<li>Uncertainty is shown as 95% Wilson confidence intervals.</li>"
            "<li>Differences between two years are tested with a two-proportion z-test; the trend across all years with the Cochran-Armitage trend test. "
            "Both treat outcomes as independent samples; where the same employees are tested repeatedly the p-values are approximate.</li>"
            "<li>Findings follow Observation, Evidence, Analysis, Risk, Recommendation. Statements of cause are hypotheses unless marked confirmed.</li></ol>")

    # 4 data quality
    vrows = [(chip({"ok": "Pass", "note": "Note", "warn": "Limitation", "error": "Error"}[s], {"ok": "good", "note": "na", "warn": "warn", "error": "crit"}[s]), esc(c), esc(r)) for s, c, r in A["validation"]]
    section(4, "Data Quality and Validation Results", table(["Result", "Check", "Finding"], vrows, "wide3")
            + "<p class='small'>Limitation and Error rows reduce the reliability of year-over-year comparison and should be resolved with the data owner before decisions rest on small differences.</p>")

    # 5 overview
    head = ["Year", "Valid outcomes"] + [f"{CAT_LABEL[c]} (count)" for c in CATS] + [f"{CAT_LABEL[c]} (%)" for c in CATS] + [esc(k) for k in others]
    rows = [[esc(y["label"]), num(y["n"])] + [num(y["count"][c]) for c in CATS] + [pct(y["rate"][c]) for c in CATS] + [f'{num(y["other"].get(k, 0))} ({pct(y["other_rate"].get(k, 0))})' for k in others] for y in Y]
    section(5, "Three-Year Performance Overview",
            table(head, rows, "num") + "<h3>Results by category (counts)</h3>" + chart_counts(A)
            + f"<p class='cap'>Counts depend on how many {esc(u)} were tested each year, so compare years on the percentage charts below, not on bar height here.</p>"
            + "<h3>Distribution of results (share of valid outcomes)</h3>" + chart_dist(A)
            + f"<p class='cap'>In {esc(last['label']) }, {pct(last['rate']['positive'])} of outcomes were positive, {pct(last['rate']['neutral'])} neutral and {pct(last['rate']['failed'])} failed.</p>")

    # 6 KPI definitions
    pass_txt = {"positive_and_neutral": "Positive + Neutral, as the source counts both as a pass.", "positive_only": "Positive only, as the source counts only the secure behaviour as a pass."}.get(
        A["pass_def"], "Not calculated: the source does not state which outcomes qualify as a pass. 'Non-failure rate' (100% - failure rate) is shown for information only and is not a pass rate.")
    section(6, "KPI Definitions and Calculation Methodology", table(["KPI", "Definition", "Formula"], [
        ["Positive Rate", "Share of valid outcomes classified Positive by the source", "Positive / Valid outcomes x 100"],
        ["Neutral Rate", "Share of valid outcomes classified Neutral by the source", "Neutral / Valid outcomes x 100"],
        ["Failure Rate", "Share of valid outcomes classified Failed by the source", "Failed / Valid outcomes x 100"],
        ["Overall Pass Rate", esc(pass_txt), "Qualifying outcomes / Valid outcomes x 100"],
        ["Percentage-point change", "Arithmetic difference between two rates", "Current rate - Previous rate"],
        ["Relative change", "Change as a proportion of the earlier rate", "(Current rate - Previous rate) / Previous rate x 100"],
        ["Testing Coverage", "Employees tested as a share of the employee population", "Employees tested / Population x 100"],
        ["Human Risk Exposure", "Failure rate, failure count and, where recorded, credential submissions and repeat failures", "As above; banded Low under 5%, Moderate 5 to under 10%, Elevated 10 to under 20%, High 20% and above (assessor's provisional bands)"],
    ], "wide3") + "<p class='small'>Percentage-point change and relative change are different measures: a move from 20% to 15% is -5.0 pp and -25.0% relative.</p>")

    # 7 trend analysis
    body = "<h3>Rates by year</h3>" + chart_trend(A)
    body += (f"<p class='cap'>Failure rate is {esc(A['trend']['failed']['kind'])} (net {pp(A['trend']['failed']['net'])}); positive rate is {esc(A['trend']['positive']['kind'])} "
             f"(net {pp(A['trend']['positive']['net'])}); neutral rate is {esc(A['trend']['neutral']['kind'])} (net {pp(A['trend']['neutral']['net'])}).</p>")
    body += "<h3>Change between years (percentage points)</h3>" + chart_yoy(A)
    body += "<p class='cap'>Bars above zero are increases in the rate. For the failure rate a bar below zero is the favourable direction; for the positive rate, above zero.</p>"
    rows = []
    for c in CATS:
        for r in A["cmp"][c]:
            rows.append([f"{CAT_LABEL[c]} Rate", esc(f'{r["from"]} to {r["to"]}') + (" (period)" if r["span"] else ""), pct(r["ra"]), pct(r["rb"]), pp(r["pp"]), rel(r["rel"]),
                         f'{r["abs"]:+,}', pval(r["p"]), "Yes" if r["p"] is not None and r["p"] < ALPHA else "No"])
    body += "<h3>Comparison table</h3>" + table(["KPI", "Comparison", "From", "To", "Change (pp)", "Relative change", "Change in count", "Test", "Significant at 5%"], rows, "num")
    rows = [[f"{CAT_LABEL[c]} Rate", esc(A["trend"][c]["kind"]), pp(A["trend"][c]["net"]), pval(A["trend"][c]["p"]),
             esc(A["best" if c != "neutral" else "best"].get(c, "n/a")) if c != "neutral" else "n/a", esc(A["worst"].get(c, "n/a")) if c != "neutral" else "n/a"] for c in CATS]
    body += "<h3>Trend across the whole period</h3>" + table(["KPI", "Pattern", "Net change", "Trend test", "Strongest year", "Weakest year"], rows, "num")
    rows = [[esc(y["label"]), pct(y["pass"]), pct(y["non_fail"]), pct(y["coverage"]), num(y["src"].get("tested_employees")), num(y["src"].get("population")),
             num(y["src"].get("campaigns")), esc(y["risk_band"])] for y in Y]
    body += "<h3>Pass rate, coverage and exposure</h3>" + table(["Year", "Overall pass rate", "Non-failure rate (information)", "Testing coverage", "Employees tested", "Population", "Campaigns", "Exposure band"], rows, "num")
    body += ("<p class='small'>Changes in counts are not comparable between years with different denominators; use the percentage-point column. "
             "'Significant' means the difference is unlikely to be sampling variation alone; it does not show what caused it.</p>")
    section(7, "Three-Year KPI Trend Analysis", body)

    # 8-10 category assessments
    def cat_section(n, c, title, meaning):
        t = A["trend"][c]
        rows = [[esc(y["label"]), num(y["count"][c]), num(y["n"]), pct(y["rate"][c]), f'{pct(y["ci"][c][0])} to {pct(y["ci"][c][1])}'] for y in Y]
        b = table(["Year", "Count", "Valid outcomes", "Rate", "95% confidence interval"], rows, "num")
        r = A["cmp"][c][-1]
        b += (f"<p><b>Observation.</b> The {CAT_LABEL[c].lower()} rate is {esc(t['kind'])} over {esc(span)}, moving from {pct(first['rate'][c])} to {pct(last['rate'][c])}.</p>"
              f"<p><b>Evidence.</b> Net change {pp(r['pp'])} ({rel(r['rel'])} relative); {pval(r['p'])}, {sig_word(r['p'])}. Trend test across all years: {pval(t['p'])}.</p>"
              f"<p><b>Analysis.</b> {meaning}</p>")
        bk = "positive_breakdown" if c == "positive" else "failed_breakdown" if c == "failed" else None
        if bk and any(y["src"].get(bk) for y in Y):
            keys = sorted({k for y in Y for k in (y["src"].get(bk) or {})})
            rows = [[esc(k)] + [f'{num((y["src"].get(bk) or {}).get(k))}' + (f' ({pct((y["src"].get(bk) or {}).get(k) / y["n"] * 100)})' if (y["src"].get(bk) or {}).get(k) is not None and y["n"] else "") for y in Y] for k in keys]
            b += f"<h3>{CAT_LABEL[c]} results by behaviour (count and share of valid outcomes)</h3>" + table(["Behaviour"] + [esc(y["label"]) for y in Y], rows, "num")
        return section(n, title, b)

    pos_mean = ("The positive rate rose while the failure rate " + ("fell" if fc["pp"] < 0 else "did not fall") + f" ({pp(fc['pp'])}) and the neutral rate moved {pp(nc['pp'])}. "
                + ("The gain in positive outcomes is therefore drawn mainly from the neutral group, not from former failers, " if pc["pp"] > 0 and abs(nc["pp"]) > abs(fc["pp"]) else "")
                + ("which improves detection but does not by itself reduce the number of employees who take the unsafe action. " if pc["pp"] > 0 and abs(nc["pp"]) > abs(fc["pp"]) else "")
                if pc["pp"] > 0 else
                f"The positive rate did not rise over the period ({pp(pc['pp'])}). Fewer or no additional employees are demonstrating the expected behaviour, whatever happened to the failure rate ({pp(fc['pp'])}). ")
    pos_mean += "A higher positive rate does not on its own mean lower organizational risk; it must be read with the failure rate and the severity of failures."
    cat_section(8, "positive", "Positive Results Assessment", esc(pos_mean))
    cat_section(9, "neutral", "Neutral Results Assessment",
                esc(("Neutral is defined by the source as: " + defs["neutral"] + " ") if defs.get("neutral") else "The source does not define Neutral precisely. ")
                + "Neutral results are treated here as neither success nor failure. They did not expose the organization in the test, but they also contributed nothing to detection. "
                + (f"At {pct(last['rate']['neutral'])} in {esc(last['label'])} the neutral group is large enough to mask weak reporting engagement: " if last["rate"]["neutral"] >= 30 else f"At {pct(last['rate']['neutral'])} in {esc(last['label'])} the neutral group is a minority of outcomes; ")
                + "whether these employees recognised the email, never opened it, or were absent cannot be determined without open and delivery data.")
    cat_section(10, "failed", "Failed Results Assessment",
                "<span>" + esc(f"The lowest failure rate was in {A['best']['failed']} and the highest in {A['worst']['failed']}. In {last['label']}, {num(last['count']['failed'])} {u} failed, "
                               f"equivalent to {last['rate']['failed'] * 10:.0f} per 1,000 tested. ")
                + esc("Assuming consistent methodology and population, a negative percentage-point change indicates improvement. " if fc["pp"] < 0 else "The failure rate has not decreased over the period. ")
                + "</span>" + "<h3>Failure rate with 95% confidence intervals</h3></p>" + chart_failure(A)
                + "<p class='cap'>Where the intervals of two years overlap substantially, the difference between them may be sampling variation.")

    # 11-12
    section(11, "Strengths and Positive Observations", "".join(oeari(s, "Maintain the activity that supports this result and keep measuring it with the same method.") for s in S)
            or "<p>The data does not show a strength that meets the evidence threshold used in this report (a favourable movement of at least 1 percentage point, or a latest-year result within benchmark).</p>")
    section(12, "Weaknesses and Performance Concerns", "".join(oeari(w, rec_for(REC_MAP.get(w["key"], "zzz")) or rec_for("oversight")) for w in Wk)
            or "<p>No weakness met the evidence threshold used in this report. Residual risk remains wherever the failure rate is above zero.</p>")
    sw = ('<div class="sw2"><div><h3>Strengths</h3><ul>' + ("".join(f"<li>{esc(s['title'])}</li>" for s in S) or "<li>None evidenced</li>") + "</ul></div><div><h3>Weaknesses</h3><ul>"
          + ("".join(f"<li>{esc(w['title'])}</li>" for w in Wk) or "<li>None evidenced</li>") + "</ul></div></div>")
    sec[-1] = sec[-1].replace("</section>", "<h3>Strengths versus weaknesses at a glance</h3>" + sw + "</section>")

    # 13 gaps
    section(13, "Identified Control Gaps", table(["Control area", "Status", "Basis", "Evidence needed to confirm or close"],
            [[esc(g["area"]), chip(g["status"].split(" (")[0], "bad" if g["status"].startswith("Confirmed") else "warn"), esc(g["basis"]), esc(g["needs"])] for g in G], "wide3")
            + "<p class='small'>'Confirmed' means the gap is visible in the supplied material itself (for example, a measure that is not recorded). It does not mean the control is absent in the organization. "
              "'Potential' gaps are consistent with the figures but are not established by them.</p>")

    # 14 risk
    expo = table(["Year", "Failure rate", "Failed (count)", "Per 1,000 tested", "Credential / data submissions", "Repeat failers", "Exposure band"],
                 [[esc(y["label"]), pct(y["rate"]["failed"]), num(y["count"]["failed"]), f'{y["rate"]["failed"] * 10:.0f}', num(y["cred"]), num(y["repeat"]), esc(y["risk_band"])] for y in Y], "num")
    direction = "decreasing" if fc["pp"] <= -1 else "increasing" if fc["pp"] >= 1 else "broadly unchanged"
    risks = [("Credential compromise", "An employee who submits credentials to a real phishing page gives an attacker valid access."),
             ("Unauthorized access", "Stolen credentials or session tokens allow access to mail, files and business systems, especially where multi-factor authentication is not enforced."),
             ("Business email compromise", "A compromised mailbox can be used to redirect payments or request data from colleagues who trust the sender."),
             ("Malware and ransomware", "Opening a malicious link or attachment is a common first step in ransomware intrusions."),
             ("Data leakage", "Employees who enter information into fraudulent forms may disclose personal or confidential data."),
             ("Wider social engineering", "Susceptibility to email pretexts suggests similar exposure to SMS, voice and messaging-app lures, which the simulation does not test.")]
    section(14, "Human Risk and Cybersecurity Implications",
            f"<p>Human-risk exposure from phishing is <b>{direction}</b> over {esc(span)} and stands in the <b>{esc(last['risk_band'])}</b> band in {esc(last['label'])} "
            f"({pct(last['rate']['failed'])}; {num(last['count']['failed'])} {esc(u)}). The bands are the assessor's provisional scale, not an organizational risk appetite.</p>" + expo
            + table(["Risk", "How the findings relate"], [[esc(a), esc(b)] for a, b in risks], "wide2")
            + "<p class='small'>These are potential consequences of the behaviour observed under test. A simulation failure does not show that any of these events occurred.</p>")

    # 15 root cause
    rows = []
    for w in Wk:
        cause, gap_, need = ROOT.get(w["key"], ("Not determined", "Not determined", "Further analysis"))
        rows.append([esc(w["title"]), esc(w["evidence"]) + f"<br><i>KPI: {esc(w['kpi'])}</i>", "<i>Hypotheses, not established:</i> " + esc(cause) + f"<br><i>Evidence needed:</i> {esc(need)}",
                     esc(gap_), esc(w["impact"]), esc(rec_for(REC_MAP.get(w["key"], "zzz")) or rec_for("oversight"))])
    section(15, "Root Cause and Gap Analysis", (table(["Finding", "Evidence / KPI", "Potential root cause", "Identified gap", "Risk implication", "Recommended action"], rows, "wide6")
            if rows else "<p>No major weakness or unfavourable trend was identified that requires root-cause analysis.</p>"))

    # 16 KPI assessment
    rows = []
    for r in SC:
        tgt = (("&le; " if r["lower"] else "&ge; ") + pct(r["approved"])) if r["approved"] is not None else "None supplied"
        prov = (("&le; " if r["lower"] else "&ge; ") + pct(r["prov"]) + "<br>" + chip(r["provisional"].replace("Target", "Benchmark"), CHIP[r["provisional"]])) if r["provisional"] else "n/a"
        rows.append([esc(r["kpi"]) + (f'<br><span class="small">{esc(r["note"])}</span>' if r["note"] else ""), pct(r["value"]), tgt, chip(r["formal"]), prov, esc(r["direction"])])
    method = ("<p><b>Rating method.</b> The latest year is compared with the target. The gap is measured relative to the target in the unfavourable direction: "
              "better than target by 20% or more = Exceeds; at or better than target = Meets; worse by up to 20% = Partially Meets; worse by more than 20% and up to 50% = Below; "
              "worse by more than 50% = Critical Attention Required; no target or no data = Not Assessable.</p>")
    if not have_targets:
        method += ("<p><b>Limitation.</b> No approved organizational targets were supplied, so the formal rating of every KPI is Not Assessable. "
                   "The 'Provisional benchmark' column applies the assessor's suggested starting benchmarks (failure rate at most 5%, positive rate at least 60%, coverage at least 95%). "
                   "They are recommendations for management to consider, not approved targets, and should be reset from the organization's own baseline and risk appetite.</p>")
    overall = (f"<p><b>Overall three-year assessment.</b> Phishing resilience is {V['word']}{esc(V['qualifier'])}. "
               f"Failure rate {pct(first['rate']['failed'])} to {pct(last['rate']['failed'])} ({pp(fc['pp'])}); positive rate {pct(first['rate']['positive'])} to {pct(last['rate']['positive'])} ({pp(pc['pp'])}).</p>")
    section(16, "KPI Performance Assessment", method + table(["KPI", f"Latest ({esc(last['label'])})", "Approved target", "Formal rating", "Provisional benchmark and rating", "Three-year direction"], rows, "num") + overall)

    # 17 improvement areas
    kp = [("Repeat failure rate", "Employees failing two or more campaigns in 12 months", "Identifies concentrated risk that an average hides"),
          ("Credential submission rate", "Recipients who entered credentials or data", "Separates the most consequential failure from a click"),
          ("Median time to first report", "Minutes from delivery to the first report", "Measures how fast the organization would detect a real campaign"),
          ("Report-to-failure ratio", "Reports divided by failures in a campaign", "Shows whether defenders outnumber victims"),
          ("Failure rate by difficulty tier", "Failure rate for easy, moderate and hard templates", "Makes years comparable"),
          ("Failure rate by segment", "Department, role, location, tenure", "Directs targeted training"),
          ("Post-training re-test failure rate", "Failure rate of remediated employees at re-test", "Measures training effectiveness directly"),
          ("Real phishing report volume", "Genuine suspicious emails reported per month", "Checks that simulated behaviour carries over to real mail")]
    section(17, "Areas for Improvement",
            "<p>The existing indicators (positive, neutral and failed rate) measure the outcome of a campaign but not the severity of failure, its concentration in individuals or groups, "
            "the speed of detection, or the difficulty of the test. They are necessary but not sufficient to measure phishing resilience.</p>"
            "<h3>Additional indicators recommended</h3>" + table(["Indicator", "Definition", "Why it is needed"], [[esc(a), esc(b), esc(c)] for a, b, c in kp], "wide3")
            + "<h3>Improvement opportunities</h3><ul>" + "".join(f"<li>{esc(r['text'])} <span class='small'>({r['id']})</span></li>" for r in R if r["phase"] != "Long") + "</ul>")

    # 18 recommendations + matrix
    rrow = lambda r: [f"<b>{r['id']}</b> {esc(r['text'])}", esc(r["addr"]), chip(r["prio"], {"High": "crit", "Medium": "warn", "Low": "na"}[r["prio"]]),
                      esc(r["outcome"]), esc(r["kpi"]), esc(r["when"]), esc(r["owner"])]
    order = {"High": 0, "Medium": 1, "Low": 2}
    Rs = sorted(R, key=lambda r: (order[r["prio"]], int(r["id"][1:])))
    mx = '<div class="matrix"><div class="mh"></div>' + "".join(f'<div class="mh">{e} effort</div>' for e in ("Low", "Medium", "High"))
    for p_ in ("High", "Medium", "Low"):
        mx += f'<div class="mh">{p_} priority</div>'
        for e in ("Low", "Medium", "High"):
            ids = [r["id"] for r in R if r["prio"] == p_ and r["effort"] == e]
            hot = " hot" if p_ == "High" and e != "High" else ""
            mx += f'<div class="mc{hot}">' + "".join(f"<b>{i}</b>" for i in ids) + "</div>"
    mx += "</div>"
    section(18, "Prioritized Recommendations",
            table(["Recommendation", "Finding addressed", "Priority", "Expected outcome", "KPI to measure", "Suggested timeline", "Suggested owner"], [rrow(r) for r in Rs], "wide6")
            + "<h3>Risk and improvement priority matrix</h3>" + mx
            + "<p class='cap'>Priority reflects the risk of the finding addressed; effort is the assessor's estimate. Shaded cells (high priority, low or medium effort) are the first to act on. "
              "Owners and dates are suggestions for management to confirm.</p>")

    # 19 roadmap
    cols = ""
    for ph, lab in (("Short", "Short term: 0 to 3 months"), ("Medium", "Medium term: 3 to 6 months"), ("Long", "Long term: 6 to 12 months")):
        cols += f'<div class="phase"><h3>{lab}</h3>' + "".join(
            f'<div class="card"><b>{r["id"]}</b> {chip(r["prio"], {"High": "crit", "Medium": "warn", "Low": "na"}[r["prio"]])}<p>{esc(r["text"])}</p>'
            f'<small>Measure: {esc(r["kpi"])}<br>Owner: {esc(r["owner"])}</small></div>' for r in R if r["phase"] == ph) + "</div>"
    section(19, "Corrective Action Plan and Implementation Roadmap", f'<div class="road">{cols}</div>')

    # 20 conclusion + five questions
    q = [("Is the organization's phishing resilience improving, deteriorating, or remaining stable?",
          f"{V['word'].capitalize()}{V['qualifier']}. Failure rate {pct(first['rate']['failed'])} to {pct(last['rate']['failed'])} ({pp(fc['pp'])}, {pval(fc['p'])}); "
          f"positive rate {pct(first['rate']['positive'])} to {pct(last['rate']['positive'])} ({pp(pc['pp'])})."),
         ("What is the most significant strength?", f"{top_s['title']}. {top_s['evidence']}" if top_s else "None met the evidence threshold."),
         ("What is the most significant weakness?", f"{top_w['title']}. {top_w['evidence']}" if top_w else "None met the evidence threshold."),
         ("What is the most critical gap requiring management attention?", f"{crit_gap['area']}: {crit_gap['basis']}" if crit_gap else "None identified."),
         ("What are the top three priorities for the next 12 months?", " ".join(f"({i + 1}) {r['text']}" for i, r in enumerate(prio)))]
    section(20, "Overall Conclusion and Management Assessment",
            f"<p>On the evidence supplied, {esc(org)}'s phishing resilience over {esc(span)} is <b>{V['word']}</b>{esc(V['qualifier'])}. "
            + (f"The main strength is that {esc(top_s['title'][0].lower() + top_s['title'][1:])}. " if top_s else "")
            + (f"The main concern is that {esc(top_w['title'][0].lower() + top_w['title'][1:])}. " if top_w else "")
            + "The conclusions hold subject to the data limitations in section 4, and the causes proposed in section 15 remain hypotheses until the evidence listed there is obtained.</p>"
            + '<h3>Executive assessment: five questions</h3><ol class="five">' + "".join(f"<li><b>{esc(a)}</b><br>{esc(b)}</li>" for a, b in q) + "</ol>")

    toc = "".join(f'<a href="#s{i + 1}">{i + 1}. {esc(t)}</a>' for i, t in enumerate(TITLES))
    sample = '<div class="sample">SAMPLE DATA. The figures in this report are invented to demonstrate the format. They do not describe any organization.</div>' if d.get("is_sample") else ""
    title = f"Three-Year Phishing Simulation Performance Assessment: {org}"
    return (f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            f"<title>{esc(title)}</title><style>{CSS}</style></head><body><div class='viz-root'>{sample}<header><p class='eyebrow'>Cybersecurity performance assessment</p>"
            f"<h1>Phishing Simulation Performance Assessment</h1><p class='sub'>{esc(org)} &middot; {esc(span)} &middot; Report date {esc(d.get('report_date') or date.today().isoformat())}"
            + (f" &middot; Prepared for {esc(d['prepared_for'])}" if d.get("prepared_for") else "") + f"</p></header><nav>{toc}</nav>{''.join(sec)}"
            "<footer>Rates are calculated from the counts supplied; percentages are of valid test outcomes unless stated. Charts start at zero. "
            "pp = percentage points. CI = confidence interval.</footer></div></body></html>")


TITLES = ["Executive Summary", "Assessment Scope and Objectives", "Data Sources and Assessment Methodology", "Data Quality and Validation Results",
          "Three-Year Performance Overview", "KPI Definitions and Calculation Methodology", "Three-Year KPI Trend Analysis", "Positive Results Assessment",
          "Neutral Results Assessment", "Failed Results Assessment", "Strengths and Positive Observations", "Weaknesses and Performance Concerns",
          "Identified Control Gaps", "Human Risk and Cybersecurity Implications", "Root Cause and Gap Analysis", "KPI Performance Assessment",
          "Areas for Improvement", "Prioritized Recommendations", "Corrective Action Plan and Implementation Roadmap", "Overall Conclusion and Management Assessment"]

CSS = """
.viz-root{color-scheme:light;--bg:#f6f6f4;--surface:#ffffff;--ink:#191919;--ink2:#5f5f5f;--line:#e2e2de;--grid:#ececec;
--positive:#257de0;--failed:#f47230;--neutral:#00b894;--other:#9887ef;--good:#006c10;--warn:#8a5a00;--bad:#b5301f;--crit:#a31515;--tint:#f1f4f9}
@media (prefers-color-scheme:dark){.viz-root{color-scheme:dark;--bg:#111;--surface:#191919;--ink:#efefef;--ink2:#a5a5a5;--line:#333;--grid:#2a2a2a;
--positive:#338ced;--failed:#e76624;--neutral:#00a888;--other:#9887ef;--good:#5fd16f;--warn:#f0b84a;--bad:#f08a70;--crit:#ff8080;--tint:#20252d}}
*{box-sizing:border-box}body{margin:0}
.viz-root{background:var(--bg);color:var(--ink);font:15px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;padding:32px 20px 60px}
.viz-root>*{max-width:1040px;margin-left:auto;margin-right:auto}
header{padding:8px 0 20px}.eyebrow{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--ink2);margin:0}
h1{font-size:32px;line-height:1.15;margin:6px 0 8px;letter-spacing:-.01em}.sub{color:var(--ink2);margin:0}
nav{columns:2;column-gap:32px;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:16px 20px;margin-bottom:20px;font-size:13.5px}
nav a{display:block;color:var(--ink);text-decoration:none;padding:2px 0}nav a:hover{text-decoration:underline}
section{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:24px 28px;margin-bottom:20px}
h2{font-size:21px;margin:0 0 14px;display:flex;gap:12px;align-items:baseline}h2 span{font-size:13px;color:var(--ink2);border:1px solid var(--line);border-radius:6px;padding:1px 8px;font-weight:600}
h3{font-size:15.5px;margin:22px 0 8px}h4{font-size:15px;margin:0 0 8px}p{margin:0 0 10px}ul,ol{margin:0 0 10px;padding-left:22px}li{margin-bottom:4px}
.small,.cap{font-size:13px;color:var(--ink2)}.cap{margin-top:4px}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px}
.tile{background:var(--tint);border-radius:8px;padding:14px 16px}.tile small{display:block;color:var(--ink2);font-size:12.5px}.tile b{display:block;font-size:30px;line-height:1.2;font-variant-numeric:tabular-nums}.tile span{font-size:13px;color:var(--ink2)}
.tw{overflow-x:auto;margin:8px 0 12px}table{border-collapse:collapse;width:100%;font-size:13.5px}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top}
th{font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--ink2);font-weight:600}
table.num td:not(:first-child){font-variant-numeric:tabular-nums}table.wide6{font-size:12.5px}table.wide6 td:first-child{width:26%}table.wide6 th,table.wide6 td{padding:8px 7px}
.chip{display:inline-flex;gap:5px;align-items:center;font-size:12.5px;font-weight:600;border:1px solid currentColor;border-radius:999px;padding:1px 9px;white-space:nowrap}
.c-good{color:var(--good)}.c-warn{color:var(--warn)}.c-bad{color:var(--bad)}.c-crit{color:var(--crit)}.c-na{color:var(--ink2)}
svg{width:100%;height:auto;display:block;margin:4px 0}.grid{stroke:var(--grid);stroke-width:1}.zero{stroke:var(--ink2);stroke-width:1}
.tick{font-size:12px;fill:var(--ink2)}.val{font-size:12.5px;fill:var(--ink);font-weight:600;font-variant-numeric:tabular-nums}.inbar{font-size:12.5px;fill:#fff;font-weight:700}
.ln{fill:none;stroke-width:2;stroke-linejoin:round}.pt{stroke:var(--surface);stroke-width:2}.err{stroke:var(--ink2);stroke-width:1.5}
.st-positive{stroke:var(--positive)}.st-neutral{stroke:var(--neutral)}.st-failed{stroke:var(--failed)}
.fl-positive{fill:var(--positive)}.fl-neutral{fill:var(--neutral)}.fl-failed{fill:var(--failed)}.fl-other{fill:var(--other)}
.bg-positive{background:var(--positive)}.bg-neutral{background:var(--neutral)}.bg-failed{background:var(--failed)}.bg-other{background:var(--other)}
.legend{display:flex;gap:18px;flex-wrap:wrap;font-size:13px;color:var(--ink2);margin:6px 0 2px}.sw{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:6px;vertical-align:-1px}
.finding{border-left:3px solid var(--line);padding:2px 0 2px 16px;margin:0 0 18px}dl{margin:0;display:grid;grid-template-columns:130px 1fr;gap:4px 14px}dt{color:var(--ink2);font-size:13px}dd{margin:0}
dl.defs{grid-template-columns:220px 1fr}
.sw2{display:grid;grid-template-columns:1fr 1fr;gap:16px}.sw2>div{background:var(--tint);border-radius:8px;padding:4px 16px 8px}
.matrix{display:grid;grid-template-columns:120px repeat(3,1fr);gap:4px;margin:8px 0}.mh{font-size:12px;color:var(--ink2);padding:6px;display:flex;align-items:center;justify-content:center;text-align:center}
.mc{min-height:56px;border:1px solid var(--line);border-radius:6px;padding:8px;display:flex;gap:6px;flex-wrap:wrap;align-content:center;justify-content:center}.mc.hot{background:var(--tint);border-color:var(--ink2)}
.mc b{font-size:12.5px;border:1px solid var(--ink2);border-radius:5px;padding:0 6px}
.road{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.phase h3{margin-top:0;border-bottom:2px solid var(--ink);padding-bottom:6px}
.card{border:1px solid var(--line);border-radius:8px;padding:10px 12px;margin-bottom:10px;font-size:13.5px}.card p{margin:6px 0}.card small{color:var(--ink2)}
.note{background:var(--tint);border-radius:8px;padding:10px 14px;margin-top:12px}.five li{margin-bottom:12px}
.sample{background:#a31515;color:#fff;font-weight:700;text-align:center;padding:10px;border-radius:8px;margin-bottom:16px}
footer{font-size:12.5px;color:var(--ink2);padding:8px 4px}
@media (max-width:760px){nav{columns:1}.road,.sw2{grid-template-columns:1fr}dl,dl.defs{grid-template-columns:1fr}section{padding:18px 16px}}
@media print{.viz-root{background:#fff;padding:0}section{break-inside:auto;border:0;padding:12px 0}nav{display:none}.finding,.card,svg,tr{break-inside:avoid}}
"""


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("data")
    ap.add_argument("-o", "--out", default="phishing-assessment.html")
    ap.add_argument("--json", help="also write every computed figure to this file")
    a = ap.parse_args()
    d = load(a.data)
    A = analyse(d)
    with open(a.out, "w", encoding="utf-8") as f:
        f.write(build(d, A))
    if a.json:
        S, W, G = findings(A, d)
        slim = {"verdict": A["verdict"], "years": [{k: y[k] for k in ("label", "n", "count", "rate", "ci", "other", "coverage", "pass", "risk_band")} for y in A["years"]],
                "comparisons": A["cmp"], "trend": A["trend"], "validation": A["validation"], "scorecard": scorecard(A),
                "strengths": S, "weaknesses": W, "gaps": G, "recommendations": recommendations(A, S, W, G)}
        with open(a.json, "w", encoding="utf-8") as f:
            json.dump(slim, f, indent=1, default=str)
    bad = [c for s, c, _ in A["validation"] if s in ("warn", "error")]
    print(f"Wrote {a.out}. Verdict: {A['verdict']['word']}. Data-quality limitations: {len(bad)}" + ("".join(f"\n  - {c}" for c in bad)))


if __name__ == "__main__":
    main()
