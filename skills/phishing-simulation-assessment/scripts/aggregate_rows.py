#!/usr/bin/env python3
"""Turn a row-level phishing platform export (one row per recipient per campaign) into the
data.json that phish_report.py reads. Standard library only; CSV input (save Excel sheets as CSV).

    python3 aggregate_rows.py export.csv --year-col Year --result-col Result \
        --map "Reported=positive,No Action=neutral,Clicked=failed,Submitted Data=failed" \
        [--employee-col Email] [--campaign-col Campaign] > data.json

Every source label must be mapped to positive, neutral, failed or other. Labels mapped to
'other' stay separate under their own name. The source label is kept in the breakdowns.
"""
import argparse
import csv
import json
import sys
from collections import Counter, defaultdict


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("csv")
    ap.add_argument("--year-col", required=True)
    ap.add_argument("--result-col", required=True)
    ap.add_argument("--map", required=True, help='"Source label=positive|neutral|failed|other,..."')
    ap.add_argument("--employee-col")
    ap.add_argument("--campaign-col")
    a = ap.parse_args()
    mapping = {}
    for part in a.map.split(","):
        k, _, v = part.rpartition("=")
        v = v.strip().lower()
        if v not in ("positive", "neutral", "failed", "other"):
            sys.exit(f"Bad class '{v}' for '{k}'.")
        mapping[k.strip().lower()] = v

    with open(a.csv, newline="", encoding="utf-8-sig") as f:
        rows = list(csv.DictReader(f))
    years = defaultdict(lambda: {"c": Counter(), "labels": defaultdict(Counter), "emp": set(), "camp": set(), "seen": set(),
                                 "dup": 0, "missing": 0, "fails": Counter()})
    unmapped = Counter()
    for r in rows:
        yr = (r.get(a.year_col) or "").strip()
        res = (r.get(a.result_col) or "").strip()
        if not yr:
            continue
        Y = years[yr]
        if not res:
            Y["missing"] += 1
            continue
        key = tuple(sorted(r.items()))
        if key in Y["seen"]:
            Y["dup"] += 1
            continue
        Y["seen"].add(key)
        cls = mapping.get(res.lower())
        if cls is None:
            unmapped[res] += 1
            continue
        Y["c"][cls] += 1
        Y["labels"][cls][res] += 1
        if a.employee_col:
            e = (r.get(a.employee_col) or "").strip().lower()
            if e:
                Y["emp"].add(e)
                if cls == "failed":
                    Y["fails"][e] += 1
        if a.campaign_col and r.get(a.campaign_col):
            Y["camp"].add(r[a.campaign_col].strip())
    if unmapped:
        sys.exit("Unmapped result labels (add them to --map): " + ", ".join(f"{k} ({v})" for k, v in unmapped.items()))

    out_years = []
    multi = False
    for yr in sorted(years):
        Y = years[yr]
        n = sum(Y["c"].values())
        y = {"label": yr, "positive": Y["c"]["positive"], "neutral": Y["c"]["neutral"], "failed": Y["c"]["failed"],
             "other": dict(Y["labels"]["other"]), "failed_breakdown": dict(Y["labels"]["failed"]),
             "positive_breakdown": dict(Y["labels"]["positive"]), "duplicates": Y["dup"], "missing": Y["missing"]}
        if a.employee_col:
            y["tested_employees"] = len(Y["emp"])
            y["repeat_failers"] = sum(1 for v in Y["fails"].values() if v >= 2)
            multi = multi or n > len(Y["emp"])
        if a.campaign_col:
            y["campaigns"] = len(Y["camp"])
        out_years.append(y)

    meth = {"same_population": None, "definition_changes": None, "methodology_changes": None, "pass_definition": None}
    if a.employee_col and len(out_years) > 1:
        sets = [years[y["label"]]["emp"] for y in out_years]
        common = set.intersection(*sets)
        union = set.union(*sets)
        share = len(common) / len(union) * 100 if union else 0
        meth["same_population"] = share >= 90
        meth["same_population_note"] = (f"{len(common):,} employees appear in every year out of {len(union):,} tested in any year ({share:.1f}% overlap), "
                                        "calculated from the employee identifier in the export.")
    json.dump({"organization": "", "report_date": "", "prepared_for": "", "sources": [a.csv], "unit_is_outcomes": multi,
               "definitions": {"positive": "", "neutral": "", "failed": ""}, "methodology": meth, "targets": {}, "years": out_years,
               "assessor_notes": {}}, sys.stdout, indent=1)


if __name__ == "__main__":
    main()
