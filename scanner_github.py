#!/usr/bin/env python3
"""
ViralTube Lab — GitHub Actions scanner (sirf Python stdlib).

GitHub Actions roz chalata hai:
  YOUTUBE_API_KEY secret se aati hai (env), kabhi print/log nahi hoti.
  history.json  = har channel ke roz ke snapshots (35 din tak)
  data.json     = website ke liye taiyaar list (growth 1d/7d ke saath)

Local test:
  python3 scanner_github.py --demo     # DEMO data.json + history.json
  YOUTUBE_API_KEY=xxxx python3 scanner_github.py
"""
import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
HISTORY_PATH = os.path.join(HERE, "history.json")
DATA_PATH = os.path.join(HERE, "data.json")
API_BASE = "https://www.googleapis.com/youtube/v3"
COST = {"search": 100, "videos": 1, "channels": 1}
IST = timezone(timedelta(hours=5, minutes=30))

DEFAULT_QUERIES = [
    "hindi shorts viral", "kids cartoon hindi", "toy truck hindi",
    "village comedy hindi", "ai tools hindi", "hindi kahani",
    "funny animals shorts", "hindi bhajan shorts",
]


class QuotaExceeded(Exception):
    pass


def today_ist():
    return datetime.now(IST).date()


def load_json(path, default):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, json.JSONDecodeError):
        return default


def save_json(path, obj):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
    os.replace(tmp, path)


class Scanner:
    def __init__(self, api_key, budget):
        self.key = api_key
        self.budget = budget
        self.spent = 0

    def call(self, endpoint, params):
        cost = COST[endpoint]
        if self.spent + cost > self.budget:
            raise QuotaExceeded(
                f"Budget khatm: {self.spent}/{self.budget} units use ho gaye.")
        params = dict(params, key=self.key)
        url = f"{API_BASE}/{endpoint}?" + urllib.parse.urlencode(params)
        try:
            with urllib.request.urlopen(url, timeout=30) as resp:
                data = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", "ignore")
            if "quotaExceeded" in body or "dailyLimitExceeded" in body:
                raise QuotaExceeded(
                    "YouTube API ki aaj ki free limit (quota) khatm ho gayi. "
                    "Purana data waise ka waisa rakha hai, kal phir scan hoga.")
            raise RuntimeError(f"YouTube API error {e.code}: {body[:300]}")
        self.spent += cost
        return data


def parse_duration(iso):
    m = re.match(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", iso or "")
    if not m:
        return 0
    h, mi, s = (int(x or 0) for x in m.groups())
    return h * 3600 + mi * 60 + s


def merge_fmt(found, cid, fmt):
    found[cid] = "Dono" if cid in found and found[cid] != fmt else fmt


def discover(scanner, region, queries, max_searches):
    """Trending + recent search se {channel_id: Shorts/Long/Dono}."""
    found = {}
    token = None
    for page in range(2):
        params = {"part": "snippet,contentDetails", "chart": "mostPopular",
                  "regionCode": region, "maxResults": 50}
        if page:
            if not token:
                break
            params["pageToken"] = token
        data = scanner.call("videos", params)
        token = data.get("nextPageToken")
        for item in data.get("items", []):
            secs = parse_duration(item.get("contentDetails", {}).get("duration"))
            merge_fmt(found, item["snippet"]["channelId"],
                      "Shorts" if 0 < secs <= 180 else "Long")

    published_after = (datetime.now(timezone.utc) - timedelta(days=3)).strftime(
        "%Y-%m-%dT%H:%M:%SZ")
    video_ids = []
    for q in queries[:max_searches]:
        data = scanner.call("search", {
            "part": "snippet", "q": q, "type": "video", "order": "viewCount",
            "publishedAfter": published_after, "regionCode": region,
            "relevanceLanguage": "hi", "maxResults": 50})
        for item in data.get("items", []):
            video_ids.append(item["id"]["videoId"])
    for i in range(0, len(video_ids), 50):
        chunk = video_ids[i:i + 50]
        if not chunk:
            break
        data = scanner.call("videos", {
            "part": "snippet,contentDetails", "id": ",".join(chunk)})
        for item in data.get("items", []):
            secs = parse_duration(item.get("contentDetails", {}).get("duration"))
            merge_fmt(found, item["snippet"]["channelId"],
                      "Shorts" if 0 < secs <= 180 else "Long")
    return found


def fetch_into_history(scanner, history, found):
    channels = history.setdefault("channels", {})
    today = today_ist().isoformat()
    ids = list(found.keys())
    stored = 0
    for i in range(0, len(ids), 50):
        chunk = ids[i:i + 50]
        data = scanner.call("channels", {
            "part": "snippet,statistics,topicDetails", "id": ",".join(chunk)})
        for item in data.get("items", []):
            sn, st = item.get("snippet", {}), item.get("statistics", {})
            topics = item.get("topicDetails", {}).get("topicCategories", [])
            category = topics[0].rstrip("/").split("/")[-1].replace("_", " ") \
                if topics else "General"
            subs = int(st.get("subscriberCount", 0) or 0)
            views = int(st.get("viewCount", 0) or 0)
            old = channels.get(item["id"], {})
            entry = {
                "name": sn.get("title", "Unknown"),
                "thumbnail": sn.get("thumbnails", {}).get("default", {}).get("url", ""),
                "category": category,
                "format": found.get(item["id"], old.get("format", "Dono")),
                "channel_created": (sn.get("publishedAt") or "")[:10],
                "video_count": int(st.get("videoCount", 0) or 0),
                "is_demo": 0,
                "snapshots": old.get("snapshots", {}),
            }
            entry["snapshots"][today] = {"subs": subs, "views": views}
            channels[item["id"]] = entry
            stored += 1
    return stored


def prune(history, keep_days=35):
    cutoff = (today_ist() - timedelta(days=keep_days)).isoformat()
    for cid in list(history.get("channels", {})):
        snaps = history["channels"][cid].get("snapshots", {})
        history["channels"][cid]["snapshots"] = {
            d: v for d, v in snaps.items() if d >= cutoff}
        if not history["channels"][cid]["snapshots"]:
            del history["channels"][cid]


def growth(snaps, days, today):
    """Aaj ke subs minus ~days pehle ke subs (sabse paas wala snapshot)."""
    if today.isoformat() not in snaps:
        return None
    target = today - timedelta(days=days)
    best, best_diff = None, None
    for dstr, v in snaps.items():
        d = date.fromisoformat(dstr)
        if d >= today:
            continue
        diff = abs((d - target).days)
        # 1d growth ke liye max 3 din purana, 7d ke liye 4-12 din purana chalega
        if days == 1 and (today - d).days > 3:
            continue
        if days == 7 and not (4 <= (today - d).days <= 12):
            continue
        if best_diff is None or diff < best_diff:
            best, best_diff = v["subs"], diff
    if best is None:
        return None
    return snaps[today.isoformat()]["subs"] - best


def build_data(history):
    today = today_ist()
    out = []
    for cid, c in history.get("channels", {}).items():
        snaps = c.get("snapshots", {})
        if not snaps:
            continue
        latest_date = max(snaps)
        latest = snaps[latest_date]
        created = c.get("channel_created") or ""
        age = None
        if created:
            try:
                age = (today - date.fromisoformat(created)).days
            except ValueError:
                age = None
        out.append({
            "id": cid, "name": c.get("name", "Unknown"),
            "thumbnail": c.get("thumbnail", ""),
            "subscribers": latest["subs"], "views": latest["views"],
            "video_count": c.get("video_count", 0),
            "category": c.get("category", "General"),
            "format": c.get("format", "Dono"),
            "channel_created": created, "age_days": age,
            "growth_1d": growth(snaps, 1, today),
            "growth_7d": growth(snaps, 7, today),
            "url": "https://www.youtube.com/" if c.get("is_demo")
                   else f"https://www.youtube.com/channel/{cid}",
            "is_demo": 1 if c.get("is_demo") else 0,
            "last_seen": latest_date,
        })
    out.sort(key=lambda c: (c["growth_1d"] is not None, c["growth_1d"] or 0),
             reverse=True)
    return {
        "generated_at": datetime.now(IST).isoformat(timespec="seconds"),
        "demo": bool(out) and all(c["is_demo"] for c in out),
        "channels": out,
    }


# ---------------------------------------------------------------- DEMO ----
DEMO = [
    ("DEMO Chhoti Gaadi Kahani", 2_450_000, 1_200_000, 1_900_000, 88_000_000, "Kids", "Shorts", 42),
    ("DEMO Village Comedy Tadka", 980_000, 210_000, 540_000, 41_000_000, "Comedy", "Dono", 96),
    ("DEMO AI Tools Hindi", 1_640_000, 135_000, 402_000, 29_500_000, "Technology", "Long", 130),
    ("DEMO Toy Truck World", 760_000, 96_000, 260_000, 33_200_000, "Kids", "Dono", 61),
    ("DEMO Bhajan Sagar", 3_100_000, 58_000, 190_000, 120_000_000, "Music", "Long", 400),
    ("DEMO Funny Animal Shorts", 540_000, 47_500, 128_000, 26_700_000, "Animals", "Shorts", 35),
    ("DEMO Gaon Ki Kahani", 425_000, 31_000, 89_000, 12_400_000, "Story", "Long", 88),
    ("DEMO Dance Dhamaka Kids", 310_000, 18_200, 52_000, 9_800_000, "Dance", "Shorts", 27),
    ("DEMO JCB Wala Bhaiya", 205_000, 12_400, 33_500, 7_100_000, "Kids", "Shorts", 54),
    ("DEMO Tech Samjho Hindi", 890_000, 9_800, 41_000, 18_900_000, "Technology", "Long", 210),
    ("DEMO Rhyme Wala Dost", 128_000, 6_300, 15_900, 4_600_000, "Kids", "Dono", 73),
    ("DEMO Purana Channel Example", 5_200_000, 2_100, 11_000, 240_000_000, "Entertainment", "Long", 900),
]


def seed_demo():
    today = today_ist()
    history = {"channels": {}}
    for i, (name, subs, g1, g7, views, cat, fmt, age) in enumerate(DEMO, 1):
        cid = f"DEMO{i:04d}"
        snaps = {}
        for d in range(7, -1, -1):
            if d == 0:
                s = subs
            elif d == 1:
                s = subs - g1
            else:
                s = subs - g7 + int((g7 - g1) * (7 - d) / 6)
            snaps[(today - timedelta(days=d)).isoformat()] = {
                "subs": max(s, 0), "views": views - d * 1_000_000}
        history["channels"][cid] = {
            "name": name, "thumbnail": "", "category": cat, "format": fmt,
            "channel_created": (today - timedelta(days=age)).isoformat(),
            "video_count": 40 + i * 7, "is_demo": 1, "snapshots": snaps}
    save_json(HISTORY_PATH, history)
    save_json(DATA_PATH, build_data(history))
    print(f"✅ DEMO data ban gaya: {len(DEMO)} demo channels "
          "(naam ke aage DEMO hai — ye asli channels nahi hain).")


def main():
    ap = argparse.ArgumentParser(description="ViralTube Lab GitHub scanner")
    ap.add_argument("--demo", action="store_true")
    ap.add_argument("--budget", type=int, default=9000)
    ap.add_argument("--region", default="IN")
    ap.add_argument("--searches", type=int, default=8)
    args = ap.parse_args()

    if args.demo:
        seed_demo()
        return 0

    api_key = os.environ.get("YOUTUBE_API_KEY", "").strip()
    if not api_key:
        print("❌ YOUTUBE_API_KEY nahi mili! GitHub repo me Settings > "
              "Secrets and variables > Actions me YOUTUBE_API_KEY naam ka "
              "secret banao. Key kisi ko mat bhejo, chat me bhi nahi.",
              file=sys.stderr)
        return 2

    history = load_json(HISTORY_PATH, {"channels": {}})
    # Demo channels asli scan ke saath mix na hon
    history["channels"] = {k: v for k, v in history.get("channels", {}).items()
                           if not v.get("is_demo")}
    scanner = Scanner(api_key, args.budget)
    stored = 0
    try:
        print(f"🔍 Scan shuru… region={args.region}, budget={args.budget}")
        found = discover(scanner, args.region, DEFAULT_QUERIES, args.searches)
        print(f"   {len(found)} channels mile, details la raha hoon…")
        stored = fetch_into_history(scanner, history, found)
    except QuotaExceeded as e:
        print(f"⏸️ {e} (use hue units: {scanner.spent})", file=sys.stderr)
        if not stored:
            return 0  # purana data.json/history.json waise hi rahega
    prune(history)
    save_json(HISTORY_PATH, history)
    data = build_data(history)
    save_json(DATA_PATH, data)
    viral = [c for c in data["channels"] if (c["growth_1d"] or 0) >= 10000]
    print(f"✅ Scan pura: {stored} channels update, kul "
          f"{len(data['channels'])} save, quota {scanner.spent}/{args.budget}.")
    print(f"🔥 Aaj viral (10,000+ subs/din): {len(viral)}")
    if not viral:
        print("ℹ️ Growth ke liye scanner ko kuch din roz chalna hoga.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
