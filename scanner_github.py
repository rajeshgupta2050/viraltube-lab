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


def clean_description(text):
    text = re.sub(r"https?://\S+|www\.\S+", "", text or "")
    text = re.sub(r"[\w.+-]+@[\w-]+\.[\w.-]+", "", text)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text).strip()
    return text[:300].rstrip() + ("…" if len(text) > 300 else "")


def collect_video(videos, seen, item):
    sn = item.get("snippet", {})
    vid = item.get("id")
    if not vid or vid in seen or not sn.get("channelId"):
        return
    seen.add(vid)
    secs = parse_duration(item.get("contentDetails", {}).get("duration"))
    fmt = "Shorts" if 0 < secs <= 180 else "Long"
    thumbs = sn.get("thumbnails", {})
    thumb = (thumbs.get("high") or thumbs.get("medium")
             or thumbs.get("default") or {}).get("url", "")
    videos.append({
        "id": vid, "title": (sn.get("title") or "").strip(),
        "description": sn.get("description") or "",
        "tags": (sn.get("tags") or [])[:15],
        "channel": sn.get("channelTitle") or "",
        "channel_id": sn.get("channelId") or "",
        "thumbnail": thumb,
        "views": int(item.get("statistics", {}).get("viewCount", 0) or 0),
        "format": fmt,
        "url": f"https://www.youtube.com/watch?v={vid}",
    })


def public_video(v, extra=None):
    out = {"title": v["title"], "channel": v["channel"],
           "channel_id": v.get("channel_id", ""), "views": v["views"],
           "format": v["format"], "url": v["url"],
           "thumbnail": v.get("thumbnail", ""), "tags": v.get("tags", [])[:10]}
    if extra:
        out.update(extra)
    return out


def build_viral(videos, subs_by_id=None):
    """Videos se viral hashtags/titles/descriptions/outliers (extra quota nahi).

    subs_by_id: {channel_id: subscribers} — outlier (views >= 5x subs) ke liye.
    """
    tag_stats = {}
    for v in videos:
        found_tags = {}
        text = v["title"] + "\n" + v["description"]
        for raw in re.findall(r"#([^\s#.,!?;:()\[\]{}<>\"']+)", text):
            tag = raw.strip("_-").lower()
            if len(tag) >= 2:
                found_tags[tag] = "#" + tag
        for raw in v["tags"]:
            tag = re.sub(r"[^\w]", "", raw.lower().replace(" ", ""))
            if len(tag) >= 2:
                found_tags.setdefault(tag, "#" + tag)
        for tag, display in found_tags.items():
            st = tag_stats.setdefault(tag, {"tag": display, "count": 0, "views": 0})
            st["count"] += 1
            st["views"] += v["views"]
    hashtags = sorted(tag_stats.values(),
                      key=lambda x: (x["views"], x["count"]), reverse=True)[:40]
    by_views = sorted(videos, key=lambda v: v["views"], reverse=True)
    titles = [public_video(v) for v in by_views if v["title"]][:30]
    viral_videos = [public_video(v) for v in by_views if v["title"]][:60]
    descriptions = []
    for v in by_views:
        desc = clean_description(v["description"])
        if len(desc) >= 40:
            descriptions.append(public_video(v, {"description": desc}))
        if len(descriptions) >= 20:
            break
    # Outlier: views subscribers ke 5 guna ya zyada (chhota channel, bada dhamaka)
    outliers = []
    subs_by_id = subs_by_id or {}
    for v in by_views:
        subs = subs_by_id.get(v.get("channel_id")) or 0
        if subs > 0 and v["views"] >= 5 * subs:
            outliers.append(public_video(v, {
                "subscribers": subs,
                "ratio": round(v["views"] / subs, 1)}))
        if len(outliers) >= 30:
            break
    outliers.sort(key=lambda x: x["ratio"], reverse=True)
    # Channel detail ke liye: har channel ki top 3 videos (kul cap 150 channels)
    top_by_channel = {}
    for v in by_views:
        cid = v.get("channel_id")
        if not cid or not v["title"]:
            continue
        lst = top_by_channel.setdefault(cid, [])
        if len(lst) < 3:
            lst.append({"title": v["title"], "views": v["views"],
                        "format": v["format"], "url": v["url"],
                        "thumbnail": v.get("thumbnail", "")})
    if len(top_by_channel) > 150:
        keep = sorted(top_by_channel,
                      key=lambda c: top_by_channel[c][0]["views"],
                      reverse=True)[:150]
        top_by_channel = {c: top_by_channel[c] for c in keep}
    return {"viral_hashtags": hashtags, "viral_titles": titles,
            "viral_descriptions": descriptions, "viral_videos": viral_videos,
            "outlier_videos": outliers,
            "channel_top_videos": top_by_channel}


def discover(scanner, region, queries, max_searches):
    """Trending + search se ({channel_id: format}, videos list).

    part me statistics jodne se quota nahi badhta (videos.list = 1 unit/call),
    aur wahi videos viral hashtags/titles/descriptions ke kaam aate hain.
    """
    found, videos, seen = {}, [], set()
    token = None
    for page in range(2):
        params = {"part": "snippet,contentDetails,statistics", "chart": "mostPopular",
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
            collect_video(videos, seen, item)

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
            "part": "snippet,contentDetails,statistics", "id": ",".join(chunk)})
        for item in data.get("items", []):
            secs = parse_duration(item.get("contentDetails", {}).get("duration"))
            merge_fmt(found, item["snippet"]["channelId"],
                      "Shorts" if 0 < secs <= 180 else "Long")
            collect_video(videos, seen, item)
    return found, videos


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


def build_data(history, viral=None):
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
    viral = viral or {}
    return {
        "generated_at": datetime.now(IST).isoformat(timespec="seconds"),
        "demo": bool(out) and all(c["is_demo"] for c in out),
        "channels": out,
        "viral_hashtags": viral.get("viral_hashtags", []),
        "viral_titles": viral.get("viral_titles", []),
        "viral_descriptions": viral.get("viral_descriptions", []),
        "viral_videos": viral.get("viral_videos", []),
        "outlier_videos": viral.get("outlier_videos", []),
        "channel_top_videos": viral.get("channel_top_videos", {}),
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


DEMO_VIRAL = {
    "viral_hashtags": [
        {"tag": "#shorts", "count": 42, "views": 98_000_000, "is_demo": 1},
        {"tag": "#viral", "count": 35, "views": 76_000_000, "is_demo": 1},
        {"tag": "#hindikahani", "count": 21, "views": 41_000_000, "is_demo": 1},
        {"tag": "#jcb", "count": 18, "views": 33_000_000, "is_demo": 1},
        {"tag": "#toytruck", "count": 15, "views": 27_000_000, "is_demo": 1},
        {"tag": "#kidsvideo", "count": 14, "views": 22_000_000, "is_demo": 1},
        {"tag": "#funny", "count": 12, "views": 19_000_000, "is_demo": 1},
        {"tag": "#bhajan", "count": 9, "views": 11_000_000, "is_demo": 1},
    ],
    "viral_titles": [
        {"title": "DEMO आधी रात को आया काला ट्रक! 😱 फिर जो हुआ…", "channel": "DEMO Chhoti Gaadi Kahani",
         "views": 45_000_000, "format": "Shorts", "url": "https://www.youtube.com/", "is_demo": 1},
        {"title": "DEMO JCB ने बचाई पुलिस कार! 🚜 मज़ेदार कहानी", "channel": "DEMO Toy Truck World",
         "views": 31_000_000, "format": "Long", "url": "https://www.youtube.com/", "is_demo": 1},
        {"title": "DEMO गाँव की सबसे funny comedy 😂 अंत तक देखो", "channel": "DEMO Village Comedy Tadka",
         "views": 24_000_000, "format": "Shorts", "url": "https://www.youtube.com/", "is_demo": 1},
    ],
    "viral_descriptions": [
        {"title": "DEMO आधी रात को आया काला ट्रक! 😱", "channel": "DEMO Chhoti Gaadi Kahani",
         "views": 45_000_000, "format": "Shorts", "url": "https://www.youtube.com/", "is_demo": 1,
         "description": "DEMO: आधी रात को खिलौना गाँव में आया काला ट्रक और उठा ले गया सारी गाड़ियाँ! "
                        "क्या JCB सबको बचा पाएगी? पूरी कहानी अंत तक देखो और channel को subscribe करो। "
                        "#shorts #hindikahani #toytruck"},
        {"title": "DEMO JCB ने बचाई पुलिस कार! 🚜", "channel": "DEMO Toy Truck World",
         "views": 31_000_000, "format": "Long", "url": "https://www.youtube.com/", "is_demo": 1,
         "description": "DEMO: पुलिस कार कीचड़ में फँस गई, फिर आई पीली JCB! बच्चों के लिए मज़ेदार "
                        "हिंदी कहानी। रोज़ नई कहानी के लिए subscribe करो। #jcb #kidsvideo #viral"},
    ],
    "viral_videos": [
        {"title": "DEMO आधी रात को आया काला ट्रक! 😱 फिर जो हुआ…", "channel": "DEMO Chhoti Gaadi Kahani",
         "channel_id": "DEMO0001", "views": 45_000_000, "format": "Shorts",
         "url": "https://www.youtube.com/", "thumbnail": "", "is_demo": 1,
         "tags": ["kala truck", "hindi kahani", "toy truck", "shorts"]},
        {"title": "DEMO JCB ने बचाई पुलिस कार! 🚜 मज़ेदार कहानी", "channel": "DEMO Toy Truck World",
         "channel_id": "DEMO0004", "views": 31_000_000, "format": "Long",
         "url": "https://www.youtube.com/", "thumbnail": "", "is_demo": 1,
         "tags": ["jcb", "kids video", "hindi story"]},
        {"title": "DEMO गाँव की सबसे funny comedy 😂 अंत तक देखो", "channel": "DEMO Village Comedy Tadka",
         "channel_id": "DEMO0002", "views": 24_000_000, "format": "Shorts",
         "url": "https://www.youtube.com/", "thumbnail": "", "is_demo": 1,
         "tags": ["village comedy", "funny", "shorts"]},
        {"title": "DEMO छोटी गाड़ी पो पो पो 🎵 बच्चों का गाना", "channel": "DEMO Rhyme Wala Dost",
         "channel_id": "DEMO0011", "views": 9_600_000, "format": "Shorts",
         "url": "https://www.youtube.com/", "thumbnail": "", "is_demo": 1,
         "tags": ["kids rhyme", "hindi song", "gaadi"]},
    ],
    "outlier_videos": [
        {"title": "DEMO छोटी गाड़ी पो पो पो 🎵 बच्चों का गाना", "channel": "DEMO Rhyme Wala Dost",
         "channel_id": "DEMO0011", "views": 9_600_000, "subscribers": 128_000, "ratio": 75.0,
         "format": "Shorts", "url": "https://www.youtube.com/", "thumbnail": "",
         "tags": ["kids rhyme", "hindi song"], "is_demo": 1},
        {"title": "DEMO आधी रात को आया काला ट्रक! 😱 फिर जो हुआ…", "channel": "DEMO Chhoti Gaadi Kahani",
         "channel_id": "DEMO0001", "views": 45_000_000, "subscribers": 2_450_000, "ratio": 18.4,
         "format": "Shorts", "url": "https://www.youtube.com/", "thumbnail": "",
         "tags": ["kala truck", "hindi kahani"], "is_demo": 1},
        {"title": "DEMO JCB ने बचाई पुलिस कार! 🚜 मज़ेदार कहानी", "channel": "DEMO Toy Truck World",
         "channel_id": "DEMO0004", "views": 31_000_000, "subscribers": 760_000, "ratio": 40.8,
         "format": "Long", "url": "https://www.youtube.com/", "thumbnail": "",
         "tags": ["jcb", "kids video"], "is_demo": 1},
    ],
    "channel_top_videos": {
        "DEMO0001": [{"title": "DEMO आधी रात को आया काला ट्रक! 😱 फिर जो हुआ…",
                      "views": 45_000_000, "format": "Shorts",
                      "url": "https://www.youtube.com/", "thumbnail": ""}],
        "DEMO0004": [{"title": "DEMO JCB ने बचाई पुलिस कार! 🚜 मज़ेदार कहानी",
                      "views": 31_000_000, "format": "Long",
                      "url": "https://www.youtube.com/", "thumbnail": ""}],
        "DEMO0011": [{"title": "DEMO छोटी गाड़ी पो पो पो 🎵 बच्चों का गाना",
                      "views": 9_600_000, "format": "Shorts",
                      "url": "https://www.youtube.com/", "thumbnail": ""}],
    },
}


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
    save_json(DATA_PATH, build_data(history, DEMO_VIRAL))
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
    stored, viral = 0, None
    try:
        print(f"🔍 Scan shuru… region={args.region}, budget={args.budget}")
        found, videos = discover(scanner, args.region, DEFAULT_QUERIES, args.searches)
        print(f"   {len(found)} channels mile, details la raha hoon…")
        stored = fetch_into_history(scanner, history, found)
        # Outlier ke liye channel subscribers chahiye — isliye viral data
        # channel details aane ke BAAD banta hai (koi extra quota nahi).
        subs_by_id = {}
        for cid, c in history.get("channels", {}).items():
            snaps = c.get("snapshots", {})
            if snaps:
                subs_by_id[cid] = snaps[max(snaps)]["subs"]
        viral = build_viral(videos, subs_by_id)
    except QuotaExceeded as e:
        print(f"⏸️ {e} (use hue units: {scanner.spent})", file=sys.stderr)
        if not stored:
            return 0  # purana data.json/history.json waise hi rahega
    prune(history)
    save_json(HISTORY_PATH, history)
    data = build_data(history, viral)
    save_json(DATA_PATH, data)
    viral_channels = [c for c in data["channels"] if (c["growth_1d"] or 0) >= 10000]
    print(f"✅ Scan pura: {stored} channels update, kul "
          f"{len(data['channels'])} save, quota {scanner.spent}/{args.budget}.")
    print(f"🔥 Aaj viral (10,000+ subs/din): {len(viral_channels)}")
    if viral:
        print(f"#️⃣ Viral hashtags: {len(viral['viral_hashtags'])}, "
              f"titles: {len(viral['viral_titles'])}, "
              f"descriptions: {len(viral['viral_descriptions'])}, "
              f"outliers: {len(viral['outlier_videos'])}")
    if not viral_channels:
        print("ℹ️ Growth ke liye scanner ko kuch din roz chalna hoga.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
