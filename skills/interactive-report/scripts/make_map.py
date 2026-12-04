#!/usr/bin/env python3
"""Build a region map (SVG paths) for one country from Natural Earth admin-1 boundaries (public domain).

    python3 make_map.py SAU > map.json          # downloads the boundaries (40 MB) on first use
    python3 make_map.py EGY --geojson ne.geojson --width 1000 --tolerance 1.2

Output: {"viewBox": [w, h], "regions": [{"id", "name", "name_ar", "d", "cx", "cy"}]}
Paste it over `MAP` in the report's index.html.
"""
import argparse, json, math, os, sys, urllib.request

URL = ("https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/"
       "geojson/ne_10m_admin_1_states_provinces.geojson")


def simplify(pts, tol):
    """Douglas-Peucker on a closed ring."""
    if len(pts) < 5:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        (ax, ay), (bx, by) = pts[a], pts[b]
        dx, dy = bx - ax, by - ay
        norm = math.hypot(dx, dy) or 1e-9
        best, idx = 0, None
        closed = dx == 0 and dy == 0  # a ring's two ends are the same point: measure from that point
        for i in range(a + 1, b):
            d = (math.hypot(pts[i][0] - ax, pts[i][1] - ay) if closed
                 else abs(dy * (pts[i][0] - ax) - dx * (pts[i][1] - ay)) / norm)
            if d > best:
                best, idx = d, i
        if idx is not None and best > tol:
            keep[idx] = True
            stack += [(a, idx), (idx, b)]
    return [p for p, k in zip(pts, keep) if k]


def area(r):
    return abs(sum(r[i][0] * r[i - 1][1] - r[i - 1][0] * r[i][1] for i in range(len(r)))) / 2


def centroid(r):
    a = cx = cy = 0
    for i in range(len(r)):
        x0, y0 = r[i - 1]
        x1, y1 = r[i]
        c = x0 * y1 - x1 * y0
        a += c
        cx += (x0 + x1) * c
        cy += (y0 + y1) * c
    return (cx / (3 * a), cy / (3 * a)) if a else r[0]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("country", help="ISO alpha-3 code, e.g. SAU, ARE, EGY, KWT")
    ap.add_argument("--geojson", default=os.path.expanduser("~/.cache/ne_admin1.geojson"))
    ap.add_argument("--width", type=float, default=1000)
    ap.add_argument("--tolerance", type=float, default=1.0, help="simplification, in output pixels")
    args = ap.parse_args()

    if not os.path.exists(args.geojson):
        os.makedirs(os.path.dirname(args.geojson), exist_ok=True)
        print("downloading Natural Earth admin-1 boundaries...", file=sys.stderr)
        urllib.request.urlretrieve(URL, args.geojson)
    feats = [f for f in json.load(open(args.geojson, encoding="utf-8"))["features"]
             if f["properties"].get("adm0_a3") == args.country.upper()]
    if not feats:
        sys.exit(f"no regions found for {args.country}")

    def polys(f):
        g = f["geometry"]
        return [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]

    lons = [p[0] for f in feats for poly in polys(f) for p in poly[0]]
    lats = [p[1] for f in feats for poly in polys(f) for p in poly[0]]
    k = math.cos(math.radians((min(lats) + max(lats)) / 2))  # keep shapes true at the country's latitude
    scale = args.width / ((max(lons) - min(lons)) * k)
    height = (max(lats) - min(lats)) * scale

    def proj(p):
        return ((p[0] - min(lons)) * k * scale, (max(lats) - p[1]) * scale)

    regions = []
    for f in feats:
        rings = [[proj(p) for p in poly[0]] for poly in polys(f)]
        rings.sort(key=area, reverse=True)
        main_area = area(rings[0])
        rings = [simplify(r, args.tolerance) for r in rings if area(r) > main_area * 0.01]  # drop tiny islands
        d = "".join("M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in r) + "Z" for r in rings)
        cx, cy = centroid(rings[0])
        p = f["properties"]
        regions.append({"id": (p.get("iso_3166_2") or p["name"]).replace("-", "").lower(),
                        "name": p["name"], "name_ar": p.get("name_ar") or p["name"],
                        "d": d, "cx": round(cx, 1), "cy": round(cy, 1)})
    json.dump({"viewBox": [round(args.width), round(height)], "regions": regions},
              sys.stdout, ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    main()
