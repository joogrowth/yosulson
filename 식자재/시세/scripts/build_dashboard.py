#!/usr/bin/env python3
"""latest.json으로 식재료시세분석(월간 보고) 화면을 만든다.
월간보고 폴더는 이 화면으로 보낸다. 폼을 따로 두지 않는다.

    cd ~/yosulson/식자재/시세
    python3 scripts/build_dashboard.py --month 2026-11 --as-of 2026-11-11
"""

import argparse
import calendar
import datetime
import html
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = os.path.dirname(ROOT)
DASH_DIR = os.path.join(REPO, "식재료시세분석")
DATA = os.path.join(ROOT, "data", "latest.json")
SHOPPING = os.path.join(ROOT, "data", "shopping_buy.json")
OUTLOOK = os.path.join(ROOT, "전망", "index.html")


def month_out_path(year, month):
    return os.path.join(DASH_DIR, "{:04d}-{:02d}".format(year, month), "index.html")


def write_month_index():
    """식재료시세분석/index.html — 월별 대시보드 목록."""
    months = []
    if os.path.isdir(DASH_DIR):
        for name in os.listdir(DASH_DIR):
            path = os.path.join(DASH_DIR, name, "index.html")
            if len(name) == 7 and name[4] == "-" and os.path.isfile(path):
                months.append(name)
    months.sort(reverse=True)
    links = []
    for m in months:
        y, mo = m.split("-")
        label = "{}년 {}월".format(int(y), int(mo))
        links.append(
            '<a class="month" href="{}/index.html">{}'
            '<span>시세 동향 대시보드 · PDF로 저장 가능</span></a>'.format(m, label)
        )
    body = "\n  ".join(links) if links else '<p class="sub">아직 월간 보고가 없습니다.</p>'
    page = """<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>요술손 · 식재료 시세 월간 보고</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Noto Sans KR',sans-serif;background:#f7f6f2;color:#28251d;line-height:1.6}
header{background:#fff;border-bottom:1px solid #e0ddd8;padding:14px 20px}
.logo{display:flex;align-items:center;gap:10px;font-weight:700;font-size:14px;color:#01696f;text-decoration:none}
.logo-icon{width:36px;height:36px;background:#fff;border:1.5px solid #000;border-radius:8px;display:flex;align-items:center;justify-content:center}
main{max-width:640px;margin:0 auto;padding:36px 16px 80px}
h1{font-size:26px;margin-bottom:8px}
.sub{color:#7a7974;font-size:14px;margin-bottom:24px}
a.month{display:block;background:#fff;border:1px solid #e0ddd8;border-radius:16px;padding:18px 20px;margin-bottom:12px;color:#01696f;text-decoration:none;font-weight:700}
a.month span{display:block;font-weight:400;color:#7a7974;font-size:14px;margin-top:4px}
.links{margin-top:28px;font-size:13px}
.links a{color:#01696f;margin-right:14px}
</style>
</head>
<body>
<header>
  <a class="logo" href="./index.html">
    <div class="logo-icon">
      <img src="data:image/png;base64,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" alt="요술손" style="width:30px;height:auto;display:block">
    </div>
    요술손케이터링
  </a>
</header>
<main>
  <h1>식재료 시세 월간 보고</h1>
  <p class="sub">달을 고르면 그달 대시보드가 열립니다. PDF는 각 화면에서 필요할 때 저장하면 됩니다.</p>
  """ + body + """
  <div class="links">
    <a href="../시세/index.html">시세 조회</a>
    <a href="../시세/전망/index.html">다음 달 제철</a>
  </div>
</main>
</body>
</html>
"""
    os.makedirs(DASH_DIR, exist_ok=True)
    index_path = os.path.join(DASH_DIR, "index.html")
    with open(index_path, "w", encoding="utf-8") as f:
        f.write(page)
    print("월 목록 → {}".format(index_path))

ALERT = 15
CAT_ORDER = ["채소", "과일", "곡물", "축산물", "수산물"]
CAT_CLASS = {"채소": "veg", "과일": "fruit", "곡물": "grain", "수산물": "fish", "축산물": "meat"}
# 월간보고 CATALOG와 동일. 별칭으로 묶어 8월 폼의 품목명을 유지한다.
CATALOG = [
    {"cat": "채소", "name": "마늘", "aliases": ["마늘", "피마늘", "깐마늘", "깐마늘(국산)"]},
    {"cat": "채소", "name": "깐마늘(수입)", "aliases": ["깐마늘(수입)"]},
    {"cat": "채소", "name": "배추", "aliases": ["배추"]},
    {"cat": "채소", "name": "얼갈이배추", "aliases": ["얼갈이배추"]},
    {"cat": "채소", "name": "알배기배추", "aliases": ["알배기배추"]},
    {"cat": "채소", "name": "고구마", "aliases": ["고구마"]},
    {"cat": "채소", "name": "생강", "aliases": ["생강"]},
    {"cat": "채소", "name": "열무", "aliases": ["열무"]},
    {"cat": "채소", "name": "건고추", "aliases": ["건고추"]},
    {"cat": "채소", "name": "풋고추", "aliases": ["풋고추"]},
    {"cat": "채소", "name": "피망", "aliases": ["피망"]},
    {"cat": "채소", "name": "참깨", "aliases": ["참깨"]},
    {"cat": "채소", "name": "들깨", "aliases": ["들깨"]},
    {"cat": "채소", "name": "땅콩", "aliases": ["땅콩"]},
    {"cat": "채소", "name": "양파", "aliases": ["양파", "적양파"]},
    {"cat": "채소", "name": "대파/쪽파", "aliases": ["파", "대파", "쪽파"]},
    {"cat": "채소", "name": "당근", "aliases": ["당근"]},
    {"cat": "채소", "name": "감자", "aliases": ["감자"]},
    {"cat": "채소", "name": "무", "aliases": ["무"]},
    {"cat": "채소", "name": "호박류", "aliases": ["호박", "애호박", "단호박", "쥬키니", "미니단호박"]},
    {"cat": "채소", "name": "양배추", "aliases": ["양배추", "적양배추"]},
    {"cat": "채소", "name": "시금치", "aliases": ["시금치"]},
    {"cat": "채소", "name": "깻잎", "aliases": ["깻잎"]},
    {"cat": "채소", "name": "부추", "aliases": ["부추"]},
    {"cat": "채소", "name": "미나리", "aliases": ["미나리"]},
    {"cat": "채소", "name": "브로콜리", "aliases": ["브로콜리"]},
    {"cat": "채소", "name": "토마토", "aliases": ["토마토"]},
    {"cat": "채소", "name": "파프리카", "aliases": ["파프리카"]},
    {"cat": "채소", "name": "가지", "aliases": ["가지"]},
    {"cat": "채소", "name": "오이", "aliases": ["오이"]},
    {"cat": "채소", "name": "상추", "aliases": ["상추", "양상추"]},
    {"cat": "채소", "name": "홍고추", "aliases": ["홍고추", "풋고추", "붉은고추"]},
    {"cat": "채소", "name": "느타리버섯", "aliases": ["느타리버섯"]},
    {"cat": "채소", "name": "새송이버섯", "aliases": ["새송이버섯", "세송이버섯"]},
    {"cat": "채소", "name": "팽이버섯", "aliases": ["팽이버섯"]},
    {"cat": "과일", "name": "사과", "aliases": ["사과"]},
    {"cat": "과일", "name": "배", "aliases": ["배"]},
    {"cat": "과일", "name": "복숭아", "aliases": ["복숭아"]},
    {"cat": "과일", "name": "포도", "aliases": ["포도"]},
    {"cat": "과일", "name": "감귤", "aliases": ["감귤"]},
    {"cat": "과일", "name": "단감", "aliases": ["단감"]},
    {"cat": "과일", "name": "바나나", "aliases": ["바나나"]},
    {"cat": "과일", "name": "참다래(키위)", "aliases": ["참다래", "키위"]},
    {"cat": "과일", "name": "파인애플", "aliases": ["파인애플"]},
    {"cat": "과일", "name": "오렌지", "aliases": ["오렌지"]},
    {"cat": "과일", "name": "레몬", "aliases": ["레몬"]},
    {"cat": "과일", "name": "체리", "aliases": ["체리"]},
    {"cat": "과일", "name": "망고", "aliases": ["망고"]},
    {"cat": "과일", "name": "딸기", "aliases": ["딸기"]},
    {"cat": "과일", "name": "수박", "aliases": ["수박"]},
    {"cat": "과일", "name": "참외", "aliases": ["참외"]},
    {"cat": "과일", "name": "멜론", "aliases": ["멜론"]},
    {"cat": "과일", "name": "방울토마토", "aliases": ["방울토마토"]},
    {"cat": "곡물", "name": "쌀", "aliases": ["쌀"]},
    {"cat": "곡물", "name": "찹쌀", "aliases": ["찹쌀"]},
    {"cat": "곡물", "name": "콩", "aliases": ["콩"]},
    {"cat": "곡물", "name": "팥", "aliases": ["팥"]},
    {"cat": "곡물", "name": "녹두", "aliases": ["녹두"]},
    {"cat": "곡물", "name": "메밀", "aliases": ["메밀"]},
    {"cat": "축산물", "name": "계란", "aliases": ["계란", "계란(특란30구/일반란)"]},
    {"cat": "축산물", "name": "우유", "aliases": ["우유", "우유(흰우유)"]},
    {"cat": "축산물", "name": "소고기(안심)", "aliases": ["소고기(안심)"]},
    {"cat": "축산물", "name": "소고기(등심)", "aliases": ["소고기(등심)"]},
    {"cat": "축산물", "name": "소고기(설도)", "aliases": ["소고기(설도)"]},
    {"cat": "축산물", "name": "소고기(양지)", "aliases": ["소고기(양지)"]},
    {"cat": "축산물", "name": "소고기(갈비)", "aliases": ["소고기(갈비)"]},
    {"cat": "축산물", "name": "돼지고기(삼겹살)", "aliases": ["돼지고기(삼겹살)"]},
    {"cat": "축산물", "name": "돼지고기(목심)", "aliases": ["돼지고기(목심)"]},
    {"cat": "축산물", "name": "돼지고기(앞다리)", "aliases": ["돼지고기(앞다리)"]},
    {"cat": "축산물", "name": "돼지고기(갈비)", "aliases": ["돼지고기(갈비)"]},
    {"cat": "축산물", "name": "닭고기", "aliases": ["닭고기(육계)", "닭고기"]},
    {"cat": "축산물", "name": "닭가슴살", "aliases": ["닭고기(가슴살)", "닭가슴살"]},
    {"cat": "축산물", "name": "닭북채", "aliases": ["닭고기(북채)", "닭북채"]},
    {"cat": "수산물", "name": "고등어", "aliases": ["고등어"]},
    {"cat": "수산물", "name": "갈치", "aliases": ["갈치"]},
    {"cat": "수산물", "name": "조기", "aliases": ["조기"]},
    {"cat": "수산물", "name": "명태", "aliases": ["명태"]},
    {"cat": "수산물", "name": "삼치", "aliases": ["삼치"]},
    {"cat": "수산물", "name": "오징어", "aliases": ["오징어", "물오징어"]},
    {"cat": "수산물", "name": "건오징어", "aliases": ["건오징어"]},
    {"cat": "수산물", "name": "건멸치", "aliases": ["건멸치"]},
    {"cat": "수산물", "name": "북어", "aliases": ["북어"]},
    {"cat": "수산물", "name": "새우", "aliases": ["새우"]},
    {"cat": "수산물", "name": "냉동대하", "aliases": ["냉동대하", "대하"]},
    {"cat": "수산물", "name": "냉동랍스테일", "aliases": ["냉동랍스테일", "랍스테일"]},
    {"cat": "수산물", "name": "굴", "aliases": ["굴"]},
    {"cat": "수산물", "name": "가리비", "aliases": ["가리비"]},
    {"cat": "수산물", "name": "전복", "aliases": ["전복"]},
    {"cat": "수산물", "name": "홍합", "aliases": ["홍합", "그린홍합"]},
    {"cat": "수산물", "name": "김", "aliases": ["김"]},
    {"cat": "수산물", "name": "미역", "aliases": ["미역", "건미역"]},
    {"cat": "수산물", "name": "다시마", "aliases": ["건다시마", "다시마"]},
    {"cat": "수산물", "name": "수입조기", "aliases": ["수입조기"]},
]


def parse_month(text):
    year, month = text.split("-")
    return int(year), int(month)


def month_span(year, month):
    last = calendar.monthrange(year, month)[1]
    return datetime.date(year, month, 1), datetime.date(year, month, last)


def previous_month(year, month):
    if month == 1:
        return year - 1, 12
    return year, month - 1


def next_month(year, month):
    if month == 12:
        return year + 1, 1
    return year, month + 1


def ym_label(day):
    return "{}년 {}월".format(day.year, day.month)


def match_item(entry_name, item):
    en = str(entry_name or "").strip()
    if not en:
        return False
    aliases = item["aliases"]
    if en in aliases:
        return True
    for a in aliases:
        if "(" in a:
            continue
        if a == "파":
            if en in ("파", "대파", "쪽파"):
                return True
            continue
        if a == "마늘":
            if en == "마늘":
                return True
            continue
        if a in ("무", "배", "김", "쌀", "오징어"):
            if en == a:
                return True
            continue
        if a in en:
            return True
    return False


def is_live(src):
    s = str(src or "")
    return "가락" in s or "노량진" in s


def avg(rows, start, end):
    inr = [r for r in rows if start <= r.get("date", "") <= end and r.get("price")]
    if not inr:
        return None
    retail = [r for r in inr if not is_live(r.get("source"))]
    live = [r for r in inr if is_live(r.get("source"))]
    use = retail or live
    units = {}
    for r in use:
        u = r.get("unit") or ""
        units[u] = units.get(u, 0) + 1
    best = max(units, key=units.get)
    use = [r for r in use if (r.get("unit") or "") == best]
    p = sum(r["price"] for r in use) / len(use)
    return {
        "price": round(p),
        "unit": best,
        "n": len(use),
        "days": len({r["date"] for r in use}),
        "source": use[0].get("source") or "",
        "last": max(r["date"] for r in use),
    }


def classify(change):
    if change is None:
        return "na", "—"
    if change >= ALERT:
        return "surge", "급등"
    if change >= 5:
        return "up", "상승"
    if change <= -ALERT:
        return "plunge", "급락"
    if change <= -5:
        return "down", "하락"
    return "flat", "보합"


def comma(n):
    return "{:,}".format(int(round(n)))


def spark_pts(series, end):
    use = [r for r in series if r.get("price") and r.get("date", "") <= end]
    use = sorted(use, key=lambda r: r["date"])[-12:]
    return [{"d": r["date"], "p": round(r["price"])} for r in use]


UNIT_FIX_100G = ("돼지고기(삼겹살)", "소고기(등심)", "감자", "부추")
SHOP_ITEMS = ("냉동대하", "냉동랍스테일")


def series_for(recs, item):
    rows = [r for r in recs if match_item(r.get("name"), item) and r.get("price") and r.get("date")]
    rows.sort(key=lambda r: r.get("date") or "")
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--month", default="", help="보고 월 YYYY-MM. 기본은 오늘이 속한 달")
    parser.add_argument("--as-of", default="", help="이번 달 평균의 마지막 날 YYYY-MM-DD")
    parser.add_argument("--data", default=DATA)
    parser.add_argument("--out", default="", help="출력 HTML. 비우면 식재료시세분석/YYYY-MM/index.html")
    args = parser.parse_args()

    today = datetime.date.today()
    if args.month:
        year, month = parse_month(args.month)
    else:
        year, month = today.year, today.month
    if not args.out:
        args.out = month_out_path(year, month)
    cur_start, cur_last = month_span(year, month)
    as_of = datetime.date.fromisoformat(args.as_of) if args.as_of else min(today, cur_last)
    if as_of < cur_start or as_of > cur_last:
        print("오류: --as-of 가 보고 월 밖입니다.", file=sys.stderr)
        return 1
    py, pm = previous_month(year, month)
    prev_start, prev_end = month_span(py, pm)
    cur_window = (cur_start.isoformat(), as_of.isoformat())
    prev_window = (prev_start.isoformat(), prev_end.isoformat())
    partial = as_of < cur_last
    cur_label = ym_label(cur_start)
    prev_label = ym_label(prev_start)
    cur_span = "{} {}일까지".format(cur_label, as_of.day) if partial else cur_label
    if partial:
        compare = "{}(한 달) → {} (각 구간 평균가)".format(prev_label, cur_span)
    else:
        compare = "{} → {} (각 월 평균가)".format(prev_label, cur_label)
    title = "{} 식재료 시세 동향".format(
        "{}월 1~{}일".format(month, as_of.day) if partial else cur_label)
    file_stamp = "{:04d}-{:02d}".format(year, month)
    partial_note = "{}은 {}일까지의 평균이라 한 달이 아닙니다.".format(cur_label, as_of.day) if partial else ""

    with open(args.data, encoding="utf-8") as f:
        recs = json.load(f)
    # KAMIS가 100g 가격으로 주는데 수집 설정에 kg/1kg로 잘못 적혀 있던 품목(원자료 단위 교정)
    for r in recs:
        if r.get("name") in UNIT_FIX_100G and str(r.get("unit")) in ("kg", "1kg") and "KAMIS" in str(r.get("source")):
            r["unit"] = "100g"
    shop = []
    if os.path.exists(SHOPPING):
        with open(SHOPPING, encoding="utf-8") as f:
            shop = json.load(f)
        if isinstance(shop, list):
            recs = recs + [r for r in shop if isinstance(r, dict) and r.get("price")]
    shop_notes = {}
    for r in sorted((x for x in shop if isinstance(x, dict) and x.get("date")), key=lambda x: x["date"]):
        if cur_window[0] <= r["date"] <= cur_window[1] and r.get("memo"):
            shop_notes[r.get("name")] = r["memo"]

    rows = []
    for item in CATALOG:
        series = series_for(recs, item)
        cur = avg(series, *cur_window)
        prev = avg(series, *prev_window)
        change = None
        cls, label = "na", "—"
        note = ""
        if cur and prev and cur["unit"] == prev["unit"] and prev["price"] > 0:
            lo = min(cur["price"], prev["price"])
            hi = max(cur["price"], prev["price"])
            if lo > 0 and hi / lo >= 2.5:
                cls, label, note = "na", "제외", "출처/단위 혼선 가능"
            else:
                change = (cur["price"] - prev["price"]) / prev["price"] * 100
                cls, label = classify(change)
                if cur["n"] <= 2:
                    note = "{}월 조사 일수 적음".format(month)
        elif cur:
            note = "전월 데이터 없음"
        elif item["name"] in ("냉동대하", "냉동랍스테일"):
            note = "쿠팡·네이버 냉동 구매"
        rows.append({
            "cat": item["cat"], "name": item["name"], "cls": cls, "label": label, "note": note,
            "change": None if change is None else round(change, 1),
            "cur": cur, "prev": prev, "spark": spark_pts(series, cur_window[1]),
        })

    visible = [r for r in rows if r["cur"]]
    with_change = [r for r in visible if r["change"] is not None and r["name"] not in SHOP_ITEMS]
    up = [r for r in with_change if r["change"] > 5]
    down = [r for r in with_change if r["change"] < -5]
    flat = [r for r in with_change if abs(r["change"]) <= 5]
    top_up = sorted(with_change, key=lambda r: -(r["change"] or 0))[:5]
    top_down = [r for r in sorted(with_change, key=lambda r: (r["change"] or 0))[:5] if (r["change"] or 0) < 0]
    alerts = sorted(
        [r for r in with_change if ALERT <= r["change"] < 150],
        key=lambda r: -(r["change"] or 0),
    )
    span = [
        r for r in recs
        if r.get("price") and prev_window[0] <= (r.get("date") or "") <= cur_window[1]
    ]
    kamis_n = sum(
        1 for r in span
        if not is_live(r.get("source")) and r.get("source") not in ("쿠팡", "쇼핑취합")
    )
    live_n = sum(1 for r in span if is_live(r.get("source")))
    has_nor = any("노량진" in str(r.get("source")) for r in span)
    if not has_nor:
        partial_note = (partial_note + " " if partial_note else "") + "이번 달은 노량진 경락을 수집하지 못했습니다(사이트 접속 제한)."

    def mover(r):
        sign = "+" if r["change"] > 0 else ""
        return (
            '<div class="mover"><div><div class="mover-name">{}</div>'
            '<div class="mover-meta">{}원/{} · 월평균</div></div>'
            '<div class="badge {}">{}{:.1f}%</div></div>'
        ).format(
            html.escape(r["name"]), comma(r["cur"]["price"]), html.escape(r["cur"]["unit"]),
            html.escape(r["cls"]), sign, r["change"],
        )

    shop_meta = {
        "냉동대하": ("DIAMOND 홍다리 얼룩새우 20미/500g · 쿠팡 로켓프레시", "", 0),
        "냉동랍스테일": ("냉동 꼬리 4oz(약 110g) · 4.54kg 약 40미", "", 0),
    }

    def purchase_pct(row):
        if row["name"] not in shop_meta or not row.get("cur") or not row.get("prev"):
            return None
        if not row["prev"]["price"]:
            return None
        return round((row["cur"]["price"] - row["prev"]["price"]) / row["prev"]["price"] * 100, 1)

    def shop_card():
        shops = [r for r in visible if r["name"] in shop_meta and purchase_pct(r) is not None]
        if not shops:
            return ""
        bits = []
        for r in shops:
            title, note, anchor = shop_meta[r["name"]]
            pct = purchase_pct(r)
            cls, _label = classify(pct)
            sign = "+" if pct > 0 else ""
            note = shop_notes.get(r["name"], note)
            bits.append(
                '<div class="mover"><div><div class="mover-name">{}</div>'
                '<div class="mover-meta">{}<br>지금 <strong>{}원/{}</strong>. {} {}원. {}</div></div>'
                '<span class="badge {}">{} 대비 {}{:.1f}%</span></div>'.format(
                    html.escape(r["name"]), html.escape(title),
                    comma(r["cur"]["price"]), html.escape(r["cur"]["unit"]),
                    html.escape(prev_label), comma(r["prev"]["price"]), html.escape(note),
                    html.escape(cls), html.escape(prev_label), sign, pct,
                )
            )
        return (
            '<div class="card keep">'
            '<div class="card-title">구매 시세 — 냉동대하 · 랍스테일</div>'
            '<div class="card-desc">KAMIS에 없는 구매 규격입니다. 쿠팡 등 쇼핑몰에서 확인한 기본 판매가(쿠폰·적립 제외)를 전월과 비교합니다. 위 상승·하락 개수에는 넣지 않습니다.</div>'
            + "".join(bits) + "</div>"
        )

    def alert_rows():
        if not alerts:
            return '<div class="empty">이번 달 급등 기준(15%)을 넘긴 신뢰 가능 품목 없음</div>'
        body = []
        for r in alerts:
            body.append(
                '<tr><td><strong>{}</strong></td><td><span class="chip {}">{}</span></td>'
                '<td class="num">{}원</td><td class="num">{}원</td>'
                '<td class="num"><span class="badge {}">+{:.1f}%</span></td>'
                '<td class="mover-meta">선구매·대체 검토</td></tr>'.format(
                    html.escape(r["name"]), CAT_CLASS.get(r["cat"], ""), html.escape(r["cat"]),
                    comma(r["cur"]["price"]), comma(r["prev"]["price"]),
                    html.escape(r["cls"]), r["change"],
                )
            )
        return (
            '<div class="card-desc">당월·전월 모두 <strong>월평균가</strong>로 비교합니다.</div>'
            + chunk_tables(
                body,
                '<thead><tr><th>품목</th><th>범주</th><th class="num">당월 평균</th>'
                '<th class="num">전월 평균</th><th class="num">변동</th><th>판단</th></tr></thead>',
            )
        )

    CAT_THEAD = (
        '<thead><tr><th>품목</th><th class="num">당월 평균</th><th class="num">전월 평균</th>'
        '<th class="num">변동</th><th>추이</th></tr></thead>'
    )
    ROW_CHUNK = 10

    def chunk_tables(trs, thead, n=ROW_CHUNK):
        if not trs:
            return ""
        bits = []
        for i in range(0, len(trs), n):
            bits.append(
                '<div class="cat-chunk"><div class="tbl-wrap"><table>{}<tbody>{}</tbody></table></div></div>'.format(
                    thead, "".join(trs[i:i + n])
                )
            )
        return "".join(bits)

    cat_html = []
    spark_payload = []
    idx = 0
    for cat in CAT_ORDER:
        cat_rows = [r for r in visible if r["cat"] == cat]
        cat_all = [r for r in rows if r["cat"] == cat]
        cat_caption = (
            '<span class="chip {}">{}</span> {} 시세 '
            '<span style="font-size:13px;color:#7a7974;font-weight:600">({}/{})</span>'.format(
                CAT_CLASS.get(cat, ""), html.escape(cat), html.escape(cat), len(cat_rows), len(cat_all)
            )
        )
        if not cat_rows:
            cat_html.append(
                '<div class="card cat-chunk"><div class="cat-h">{}</div>'
                '<div class="cat-empty">이 범주 시세 없음</div></div>'.format(cat_caption)
            )
            continue
        trs = []
        for r in cat_rows:
            sign = "" if r["change"] is None else ("+" if r["change"] > 0 else "")
            if r["change"] is None:
                if r["name"] in shop_meta and purchase_pct(r) is not None:
                    pct = purchase_pct(r)
                    pcls, _plabel = classify(pct)
                    psign = "+" if pct > 0 else ""
                    change_cell = '<span class="badge {}">{} 대비 {}{:.1f}%</span>'.format(
                        html.escape(pcls), html.escape(prev_label), psign, pct,
                    )
                else:
                    if r["note"] == "전월 데이터 없음":
                        badge = "—"
                    elif r["note"] == "쿠팡·네이버 냉동 구매":
                        badge = r["note"]
                    else:
                        badge = "제외" if r["note"] else "—"
                    change_cell = '<span class="badge na">{}</span>'.format(html.escape(badge))
            else:
                change_cell = '<span class="badge {}">{}{:.1f}%</span>'.format(
                    html.escape(r["cls"]), sign, r["change"]
                )
            if r["cur"]:
                if r["name"] in shop_meta:
                    extra = '<div class="mover-meta">{}</div>'.format(html.escape(shop_meta[r["name"]][0]))
                else:
                    extra = '<div class="mover-meta">{}일 평균{}</div>'.format(
                        r["cur"].get("days", r["cur"]["n"]),
                        (" · " + html.escape(r["cur"]["source"])) if r["cur"].get("source") else "",
                    )
                cur_cell = "{}원/{}".format(comma(r["cur"]["price"]), html.escape(r["cur"]["unit"]))
            else:
                extra = '<div class="mover-meta">쿠팡·네이버 냉동 · 결제 단가 없음</div>'
                cur_cell = '<span style="color:#a9a7a1">없음</span>'
            sid = "sp{}".format(idx)
            idx += 1
            spark_payload.append({"id": sid, "pts": r["spark"]})
            trs.append(
                "<tr><td><strong>{}</strong>{}</td>"
                '<td class="num">{}</td>'
                '<td class="num">{}</td>'
                '<td class="num">{}</td>'
                '<td><canvas class="spark" id="{}"></canvas></td></tr>'.format(
                    html.escape(r["name"]), extra,
                    cur_cell,
                    (comma(r["prev"]["price"]) + "원") if r.get("prev") else "—",
                    change_cell, sid,
                )
            )
        pieces = []
        i = 0
        first = True
        while i < len(trs):
            n = 8 if first else ROW_CHUNK
            cap = '<caption class="cat-h">{}</caption>'.format(cat_caption) if first else ""
            pieces.append(
                '<div class="card cat-chunk"><div class="tbl-wrap"><table>{}{}<tbody>{}</tbody>'
                "</table></div></div>".format(cap, CAT_THEAD, "".join(trs[i:i + n]))
            )
            i += n
            first = False
        cat_html.append("".join(pieces))

    blank = [r["name"] for r in rows if not r["cur"]]
    if blank:
        blank_note = "{} 조사 없음(비움): {}. 지난 출하기 가격을 당월에 넣지 않습니다.".format(
            cur_label, ", ".join(blank)
        )
    else:
        blank_note = "이번 달 조사가 빈 품목은 없습니다."

    page = """<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="apple-mobile-web-app-title" content="식재료 시세 분석">
<title>요술손_시세월간보고_""" + file_stamp + """</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Apple SD Gothic Neo','Noto Sans KR',sans-serif;background:#f7f6f2;color:#28251d;font-size:16px;line-height:1.6}
header{background:#fff;border-bottom:1px solid #e0ddd8;padding:14px 20px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.logo{display:flex;align-items:center;gap:10px;font-weight:700;font-size:14px;color:#01696f;text-decoration:none}
.logo-icon{width:36px;height:36px;background:#fff;border:1.5px solid #000;border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.hdr-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.hdr-link{font-size:12px;color:#01696f;text-decoration:none;border-bottom:1px solid #01696f;font-weight:600}
main{max-width:860px;margin:0 auto;padding:28px 16px 80px}
h1{font-size:26px;font-weight:700;margin-bottom:6px}
.subtitle{font-size:14px;color:#7a7974;margin-bottom:20px}
.btn{background:#01696f;color:#fff;border:none;border-radius:10px;padding:12px 16px;font-size:14px;font-weight:700;cursor:pointer;font-family:inherit}
.card{background:#fff;border:1px solid #e0ddd8;border-radius:16px;padding:20px;margin-bottom:14px}
.card-title{font-size:11px;font-weight:700;color:#7a7974;text-transform:uppercase;letter-spacing:.07em;margin-bottom:10px}
.card-desc{font-size:13px;color:#7a7974;margin-bottom:14px;line-height:1.6}
.report-head{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-end;margin-bottom:8px}
.report-meta{font-size:13px;color:#7a7974}
.stat-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
@media(max-width:640px){.stat-grid{grid-template-columns:1fr 1fr}}
.stat{border:1px solid #e0ddd8;border-radius:12px;padding:14px;text-align:center}
.stat-n{font-size:22px;font-weight:700}
.stat-l{font-size:12px;color:#7a7974;margin-top:2px}
.stat.up .stat-n{color:#c0392b}
.stat.down .stat-n{color:#1c5f8c}
.stat.flat .stat-n{color:#1e7a3d}
.stat.miss .stat-n{color:#7a7974}
.two-col{display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media(max-width:640px){.two-col{grid-template-columns:1fr}}
.mover{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #e8e6e1}
.mover:last-child{border-bottom:none}
.mover-name{font-size:14px;font-weight:700}
.mover-meta{font-size:12px;color:#7a7974}
.badge{display:inline-block;font-size:12px;font-weight:700;padding:3px 10px;border-radius:99px;white-space:nowrap}
.badge.surge{background:#fbe4e4;color:#c0392b}
.badge.up{background:#fdeee0;color:#c0631a}
.badge.flat{background:#e3f2e6;color:#1e7a3d}
.badge.down{background:#e1eef7;color:#1c5f8c}
.badge.plunge{background:#eee7f7;color:#6c4ab0}
.badge.na{background:#eeece7;color:#7a7974}
.chip{display:inline-block;font-size:11px;font-weight:700;padding:3px 9px;border-radius:99px;margin-right:6px}
.chip.veg{background:#e3f2e6;color:#1e7a3d}
.chip.fruit{background:#fdeee0;color:#c0631a}
.chip.grain{background:#f1ead9;color:#8a6d1f}
.chip.fish{background:#e1eef7;color:#1c5f8c}
.chip.meat{background:#fbe4e4;color:#b23b3b}
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{text-align:left;padding:9px 6px;border-bottom:1px solid #e8e6e1;vertical-align:middle}
th{color:#7a7974;font-weight:600;font-size:11px;text-transform:uppercase;letter-spacing:.05em}
td.num{text-align:right;font-variant-numeric:tabular-nums}
.spark{width:88px;height:28px;display:block}
.empty{font-size:13px;color:#a9a7a1;text-align:center;padding:20px 0}
.cat-h{font-size:18px;font-weight:700;margin:22px 0 10px;display:flex;align-items:center;gap:8px}
caption.cat-h{display:table-caption;caption-side:top;text-align:left;margin:0 0 12px}
.cat-chunk .cat-h{margin:0 0 12px}
.cat-empty{font-size:13px;color:#7a7974;padding:8px 0 4px}
.footer-note{font-size:12px;color:#7a7974;margin-top:24px;line-height:1.6}
.pdf-tip{font-size:12px;color:#7a7974;margin-top:6px}
.print-banner{display:none}
.tbl-wrap{overflow-x:auto}
.cat-chunk + .cat-chunk thead{display:none}
@media print{
  @page{size:A4;margin:18mm 14mm 22mm 14mm}
  html,body{height:auto}
  body{background:#fff;color:#000;font-size:11pt;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  header,.no-print,.pdf-tip{display:none!important}
  .print-banner{display:block;margin-bottom:12px;padding-bottom:10px;border-bottom:2px solid #01696f;break-after:avoid;page-break-after:avoid}
  .print-banner .brand{font-size:13pt;font-weight:700;color:#01696f}
  .print-banner .ptitle{font-size:16pt;font-weight:700;margin-top:4px}
  .print-banner .pmeta{font-size:9pt;color:#555;margin-top:4px}
  main{max-width:100%;padding:0}
  h1,.subtitle{display:none}
  .card{border:1px solid #bbb;border-radius:8px;padding:12px;margin:0 0 12px;break-inside:auto;page-break-inside:auto}
  .card.keep,.mover,.footer-note{break-inside:avoid;page-break-inside:avoid}
  .tbl-wrap{overflow:visible!important}
  .cat-chunk{break-inside:auto;page-break-inside:auto}
  .cat-chunk table{break-inside:avoid;page-break-inside:avoid}
  caption.cat-h,.cat-h{break-after:avoid;page-break-after:avoid;margin:0 0 10px;font-size:13pt}
  .stat-grid{gap:6px}
  .stat{padding:8px;border-radius:8px;break-inside:avoid}
  .stat-n{font-size:16pt}
  table{font-size:9.5pt;border-collapse:separate;border-spacing:0;page-break-inside:auto}
  thead{display:table-header-group}
  .cat-chunk + .cat-chunk thead{display:table-header-group}
  tr,th,td{break-inside:avoid;page-break-inside:avoid}
  th,td{padding:6px 4px}
  .spark{width:70px;height:22px}
  .footer-note{font-size:8.5pt;margin-top:12px}
}
</style>
</head>
<body>
<header>
  <a class="logo" href="../index.html">
    <div class="logo-icon">
      <img src="data:image/png;base64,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" alt="요술손" style="width:30px;height:auto;display:block">
    </div>
    요술손케이터링
  </a>
  <div class="hdr-actions no-print">
    <a class="hdr-link" href="../index.html">월 목록</a>
    <a class="hdr-link" href="../../시세/index.html">시세 조회</a>
    <a class="hdr-link" href="../../시세/전망/index.html">다음 달 제철</a>
    <button class="btn" type="button" id="btn-print">PDF로 저장</button>
  </div>
</header>
<main>
  <div class="print-banner">
    <div class="brand">요술손케이터링</div>
    <div class="ptitle">""" + html.escape(title) + """</div>
    <div class="pmeta">요술손케이터링 · KAMIS·가락도매""" + ("·노량진경락" if has_nor else "") + """(월평균) · 비교 """ + html.escape(compare) + """ · 시세 품목 """ + str(len(visible)) + """개</div>
  </div>
  <h1>식재료 시세 월간 보고</h1>
  <p class="subtitle">구매 대비·대체 판단을 위한 시장 시세 동향 보고서 (원가 장부가 아님)</p>
  <p class="pdf-tip no-print">PDF: 오른쪽 위 <strong>PDF로 저장</strong> → 인쇄 창에서 <strong>머리글 및 바닥글</strong>을 끄고, 왼쪽 아래 <strong>PDF → PDF로 저장</strong></p>

  <div class="card keep">
    <div class="report-head">
      <div>
        <div class="card-title">보고서</div>
        <div style="font-size:20px;font-weight:700">""" + html.escape(title) + """</div>
      </div>
      <div class="report-meta">비교 기준: """ + html.escape(compare) + """<br>
      시세 있는 품목 """ + str(len(visible)) + """ / 전체 """ + str(len(rows)) + """개 · 기록 """ + str(kamis_n) + """건""" + (" · {} {}건".format("가락/노량진" if has_nor else "가락", live_n) if live_n else "") + """</div>
    </div>
    <div class="stat-grid">
      <div class="stat up"><div class="stat-n">""" + str(len(up)) + """</div><div class="stat-l">상승</div></div>
      <div class="stat down"><div class="stat-n">""" + str(len(down)) + """</div><div class="stat-l">하락</div></div>
      <div class="stat flat"><div class="stat-n">""" + str(len(flat)) + """</div><div class="stat-l">보합</div></div>
      <div class="stat miss"><div class="stat-n">""" + str(len(visible)) + """</div><div class="stat-l">시세 표시 중</div></div>
    </div>
  </div>

  <div class="card keep">
    <div class="card-title">한눈에 — 전월 대비 변동 Top</div>
    <div class="two-col">
      <div>
        <div class="card-desc" style="margin-bottom:4px">오른 품목</div>
        """ + ("".join(mover(r) for r in top_up) or '<div class="empty">비교 가능한 상승 품목 없음</div>') + """
      </div>
      <div>
        <div class="card-desc" style="margin-bottom:4px">내린 품목</div>
        """ + ("".join(mover(r) for r in top_down) or '<div class="empty">하락 품목 없음</div>') + """
      </div>
    </div>
  </div>

  <div class="card">
    <div class="card-title">주의 품목 — 미리 구매·대체 검토</div>
    <div class="card-desc">전월 대비 급등 기준을 넘긴 품목입니다. 메뉴 대체·선구매 검토용.</div>
    """ + alert_rows() + """
  </div>

  """ + shop_card() + """

  """ + "".join(cat_html) + """

  <p class="footer-note">
    출처: KAMIS 소매. 소매 조사가 있으면 소매를 쓰고, 없는 품목만 가락·노량진으로 보완합니다. 실제 구매처 단가와 다를 수 있습니다.
    보고 범위: 채소·과일·곡물·축산물·수산물. 버터·치즈·소스 등 가공품은 제외.
    """ + html.escape(partial_note) + """
    """ + html.escape(blank_note) + """
  </p>
</main>
<script>
(function(){
  document.getElementById('btn-print').onclick = function(){ setTimeout(function(){ window.print(); }, 50); };
  var sparks = """ + json.dumps(spark_payload, ensure_ascii=False) + """;
  sparks.forEach(function(s){
    var canvas = document.getElementById(s.id);
    if(!canvas) return;
    var ctx = canvas.getContext('2d');
    var W = 88, H = 28;
    var dpr = window.devicePixelRatio || 1;
    canvas.width = W*dpr; canvas.height = H*dpr;
    canvas.style.width = W+'px'; canvas.style.height = H+'px';
    ctx.setTransform(dpr,0,0,dpr,0,0);
    var pts = s.pts || [];
    if(pts.length < 2){
      ctx.strokeStyle = '#d4d1ca';
      ctx.beginPath(); ctx.moveTo(4,H/2); ctx.lineTo(W-4,H/2); ctx.stroke();
      return;
    }
    var prices = pts.map(function(p){ return p.p; });
    var min = Math.min.apply(null, prices), max = Math.max.apply(null, prices);
    if(min === max){ min -= 1; max += 1; }
    ctx.strokeStyle = '#01696f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    pts.forEach(function(p, i){
      var x = 4 + (W-8) * (i/(pts.length-1));
      var y = H-4 - (H-8) * ((p.p-min)/(max-min));
      if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    });
    ctx.stroke();
  });
})();
</script>
</body>
</html>
"""
    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    with open(args.out, "w", encoding="utf-8") as f:
        f.write(page)
    write_month_index()
    ny, nm = next_month(year, month)
    write_outlook(rows, cur_label, "{}년 {}월".format(ny, nm), as_of, partial, compare)
    print("시세 {}개 표시 → {}".format(len(visible), args.out))
    return 0


def write_outlook(rows, cur_label, next_label, as_of, partial, compare):
    changed = [r for r in rows if r.get("change") is not None and r.get("cur")]
    good = [r for r in sorted(changed, key=lambda r: r["change"]) if r["change"] <= -8][:5]
    heavy = [r for r in sorted(changed, key=lambda r: -(r["change"] or 0)) if r["change"] >= ALERT][:6]
    by_name = {r["name"]: r for r in rows}

    def line(name, text):
        return '<div class="item"><strong>{}</strong><span>{}</span></div>'.format(
            html.escape(name), html.escape(text)
        )

    def price_line(r):
        sign = "+" if r["change"] > 0 else ""
        return line(
            r["name"],
            "전월 대비 {}{:.1f}%. {}원/{}.".format(
                sign, r["change"], comma(r["cur"]["price"]), r["cur"]["unit"]
            ),
        )

    good_html = "".join(price_line(r) for r in good) or '<div class="item"><span>전월보다 8% 넘게 내린 품목이 없습니다.</span></div>'
    heavy_html = "".join(price_line(r) for r in heavy) or '<div class="item"><span>급등 기준(15%)을 넘긴 품목이 없습니다.</span></div>'
    later = []
    berry = by_name.get("딸기")
    if not berry or not berry.get("cur"):
        later.append(line("딸기", "국산 설향은 12월 전후. 이번 달 조사는 비워 둡니다."))
    cabbage = by_name.get("배추")
    cabbage_note = ""
    if cabbage and cabbage.get("change") is not None:
        sign = "+" if cabbage["change"] > 0 else ""
        cabbage_note = "배추는 전월 대비 {}{:.1f}% ({}원/{}).".format(
            sign, cabbage["change"], comma(cabbage["cur"]["price"]), cabbage["cur"]["unit"]
        )
    when = "{} {}일까지".format(cur_label, as_of.day) if partial else cur_label
    page = """<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<title>다음 달 제철 — 요술손</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Apple SD Gothic Neo','Noto Sans KR',sans-serif;background:#f7f6f2;color:#28251d;font-size:16px;line-height:1.6}
header{background:#fff;border-bottom:1px solid #e0ddd8;padding:14px 20px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.logo{display:flex;align-items:center;gap:10px;font-weight:700;font-size:14px;color:#01696f;text-decoration:none}
.logo-icon{width:36px;height:36px;background:#fff;border:1.5px solid #000;border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.hdr-link{font-size:12px;color:#01696f;text-decoration:none;border-bottom:1px solid #01696f;font-weight:600}
main{max-width:720px;margin:0 auto;padding:24px 16px 88px}
h1{font-size:26px;font-weight:700;margin-bottom:6px}
.subtitle{font-size:14px;color:#7a7974;margin-bottom:20px}
.card{background:#fff;border:1px solid #e0ddd8;border-radius:16px;padding:20px;margin-bottom:12px}
.card-title{font-size:11px;font-weight:700;color:#7a7974;letter-spacing:.07em;text-transform:uppercase;margin-bottom:10px}
.item{padding:10px 0;border-bottom:1px solid #e8e6e1}
.item:last-child{border-bottom:none}
.item strong{display:block;font-size:16px}
.item span{font-size:13px;color:#7a7974}
.note{font-size:13px;color:#7a7974;margin-top:8px;line-height:1.65}
</style>
</head>
<body>
<header>
  <a class="logo" href="../../식재료시세분석/index.html">
    <div class="logo-icon">
      <img src="data:image/png;base64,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" alt="요술손" style="width:30px;height:auto;display:block">
    </div>
    요술손케이터링
  </a>
  <a class="hdr-link" href="../../식재료시세분석/index.html">월간 보고 · PDF</a>
</header>
<main>
  <h1>다음 달 제철</h1>
  <p class="subtitle">""" + html.escape(when) + """ 시세와 겹친 구매·대체 참고입니다. """ + html.escape(cabbage_note) + """</p>

  <div class="card">
    <div class="card-title">""" + html.escape(cur_label) + """ — 쓰기 좋은 쪽</div>
    """ + good_html + """
  </div>

  <div class="card">
    <div class="card-title">""" + html.escape(cur_label) + """ — 부담 · 대체 검토</div>
    """ + heavy_html + """
  </div>

  <div class="card">
    <div class="card-title">""" + html.escape(next_label) + """에 열리는 쪽</div>
    """ + ("".join(later) or '<div class="item"><span>이번 수집에서 다음 달로 미룰 품목을 따로 두지 않았습니다.</span></div>') + """
  </div>

  <p class="note">출처: KAMIS 소매. 비교 """ + html.escape(compare) + """. 작황 예언이 아니라 이번 달 조사 평균입니다.</p>
</main>
</body>
</html>
"""
    with open(OUTLOOK, "w", encoding="utf-8") as f:
        f.write(page)
    print("전망 → {}".format(OUTLOOK))


if __name__ == "__main__":
    raise SystemExit(main())
