import json
import os
import random
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from bs4 import BeautifulSoup

TMDB_API_KEY = os.environ.get("TMDB_API_KEY", "").strip()
OUTPUT_PATH = "showtimes.json"
MELB_TZ = ZoneInfo("Australia/Melbourne")

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "en-AU,en;q=0.9",
    "Referer": "https://www.cinemanova.com.au/films-now-showing",
}

RETRYABLE_HTTP_CODES = {408, 425, 429, 500, 502, 503, 504}

MELBOURNE_VENUES = [
    {"cinemaId": "mel-acmi", "cinema": "ACMI", "label": "Federation Square", "url": "https://www.acmi.net.au/whats-on/"},
    {"cinemaId": "mel-hoyts-mc", "cinema": "HOYTS Melbourne Central", "label": "CBD", "url": "https://www.hoyts.com.au/cinemas/melbourne-central"},
    {"cinemaId": "mel-kino", "cinema": "Kino Cinema", "label": "CBD", "url": "https://www.palacecinemas.com.au/cinemas/the-kino-melbourne"},
    {"cinemaId": "mel-nova", "cinema": "Cinema Nova", "label": "Carlton", "url": "https://www.cinemanova.com.au/films-now-showing"},
    {"cinemaId": "mel-astor", "cinema": "The Astor Theatre", "label": "St Kilda", "url": "https://www.astortheatre.net.au/"},
    {"cinemaId": "mel-imax", "cinema": "IMAX Melbourne", "label": "Carlton", "url": "https://imaxmelbourne.com.au/"},
    {"cinemaId": "mel-classic", "cinema": "Classic Cinemas", "label": "Elsternwick", "url": "https://www.classiccinemas.com.au/"},
    {"cinemaId": "mel-como", "cinema": "Palace Cinema Como", "label": "South Yarra", "url": "https://www.palacecinemas.com.au/cinemas/palace-cinema-como"},
    {"cinemaId": "mel-village-jam", "cinema": "Village Jam Factory", "label": "South Yarra", "url": "https://villagecinemas.com.au/cinemas/jam-factory"},
    {"cinemaId": "mel-lido", "cinema": "Lido Cinemas", "label": "Hawthorn", "url": "https://www.lidocinemas.com.au/"},
    {"cinemaId": "mel-rivoli", "cinema": "Village Rivoli", "label": "Camberwell", "url": "https://villagecinemas.com.au/cinemas/rivoli"},
    {"cinemaId": "mel-balwyn", "cinema": "Palace Balwyn", "label": "Balwyn", "url": "https://www.palacecinemas.com.au/cinemas/palace-balwyn"},
    {"cinemaId": "mel-brighton", "cinema": "Palace Brighton Bay", "label": "Brighton", "url": "https://www.palacecinemas.com.au/cinemas/palace-brighton-bay"},
    {"cinemaId": "mel-dendy-brighton", "cinema": "Dendy Brighton", "label": "Brighton", "url": "https://www.dendy.com.au/cinemas/brighton"},
    {"cinemaId": "mel-cameo", "cinema": "Cameo Cinemas", "label": "Belgrave", "url": "https://www.cameocinemas.com.au/"},
    {"cinemaId": "mel-sun", "cinema": "Sun Theatre", "label": "Yarraville", "url": "https://www.suntheatre.com.au/"},
    {"cinemaId": "mel-westgarth", "cinema": "Palace Westgarth", "label": "Northcote", "url": "https://www.palacecinemas.com.au/cinemas/palace-westgarth"},
    {"cinemaId": "mel-pentridge", "cinema": "Palace Pentridge", "label": "Coburg", "url": "https://www.palacecinemas.com.au/cinemas/palace-pentridge"},
    {"cinemaId": "mel-hoyts-highpoint", "cinema": "HOYTS Highpoint", "label": "Maribyrnong", "url": "https://www.hoyts.com.au/cinemas/highpoint"},
    {"cinemaId": "mel-hoyts-chadstone", "cinema": "HOYTS Chadstone", "label": "Chadstone", "url": "https://www.hoyts.com.au/cinemas/chadstone"},
    {"cinemaId": "mel-village-southland", "cinema": "Village Southland", "label": "Cheltenham", "url": "https://villagecinemas.com.au/cinemas/southland"},
    {"cinemaId": "mel-village-doncaster", "cinema": "Village Doncaster", "label": "Doncaster", "url": "https://villagecinemas.com.au/cinemas/doncaster"},
    {"cinemaId": "mel-hoyts-ringwood", "cinema": "HOYTS Eastland", "label": "Ringwood", "url": "https://www.hoyts.com.au/cinemas/eastland"},
]

PALACE_IDS = {
    "mel-kino",
    "mel-como",
    "mel-balwyn",
    "mel-brighton",
    "mel-westgarth",
    "mel-pentridge",
}
CLASSIC_GROUP_IDS = {"mel-classic", "mel-lido", "mel-cameo"}


def melb_today() -> datetime:
    """Current datetime in Australia/Melbourne timezone."""
    return datetime.now(MELB_TZ)


def fetch_html(
    url: str,
    timeout: int = 25,
    retries: int = 3,
    base_delay: float = 1.5,
) -> str:
    """Fetches HTML with retry + exponential backoff on transient errors."""
    last_err: Exception | None = None
    for attempt in range(retries + 1):
        try:
            req = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read().decode("utf-8", errors="ignore")
        except urllib.error.HTTPError as err:
            last_err = err
            if err.code not in RETRYABLE_HTTP_CODES or attempt == retries:
                raise
        except (urllib.error.URLError, TimeoutError, OSError) as err:
            last_err = err
            if attempt == retries:
                raise

        delay = base_delay * (2 ** attempt) + random.uniform(0.1, 0.6)
        time.sleep(delay)

    raise last_err if last_err else RuntimeError(f"Failed to fetch {url}")


def normalize_title(title: str) -> str:
    t = re.sub(r"\[[^\]]+\]", "", title or "")
    t = re.sub(
        r"\s*[-–]\s*(35mm|70mm|4k|digital|print|restoration|director's cut).*$",
        "",
        t,
        flags=re.I,
    )
    return re.sub(r"\s+", " ", t).strip()


def extract_times(text: str) -> list[str]:
    found = re.findall(
        r"\b(\d{1,2}:\d{2}\s?(?:am|pm)|\d{1,2}\s?(?:am|pm))\b", text, flags=re.I
    )
    out = []
    for raw in found:
        clean = raw.strip().lower().replace(" ", "")
        for fmt in ("%I:%M%p", "%I%p"):
            try:
                dt = datetime.strptime(clean, fmt)
                val = dt.strftime("%H:%M")
                if val not in out:
                    out.append(val)
                break
            except ValueError:
                continue
    return out


def parse_human_date(heading_text: str) -> str:
    """Turns 'Today · Monday 28 December' or 'Wednesday, 30th December' into 'YYYY-MM-DD'."""
    today = melb_today()
    match = re.search(r"(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)", heading_text or "")
    if match:
        day_str, month_str = match.group(1), match.group(2)
        for fmt in ("%d %B %Y", "%d %b %Y"):
            try:
                dt = datetime.strptime(f"{day_str} {month_str} {today.year}", fmt)
                if dt.month == 1 and today.month == 12:
                    dt = dt.replace(year=today.year + 1)
                return dt.strftime("%Y-%m-%d")
            except ValueError:
                continue
    return today.strftime("%Y-%m-%d")


def scrape_json_ld_events(url: str, venue: dict) -> list[dict]:
    """Extracts schema.org ScreeningEvent / Event entries (ACMI)."""
    html = fetch_html(url)
    soup = BeautifulSoup(html, "html.parser")
    results = []
    for script in soup.find_all("script", type="application/ld+json"):
        try:
            data = json.loads(script.string or "")
        except Exception:
            continue
        nodes = data if isinstance(data, list) else data.get("@graph", [data])
        for node in nodes:
            if not isinstance(node, dict):
                continue
            ntype = str(node.get("@type", "")).lower()
            if "event" not in ntype:
                continue
            title = normalize_title(node.get("name", ""))
            start = str(node.get("startDate", ""))
            if not title or not start:
                continue
            date_id = start[:10] if len(start) >= 10 else ""
            time_str = start[11:16] if len(start) >= 16 and ":" in start[11:16] else ""
            results.append({
                "title": title,
                "dateId": date_id,
                "times": [time_str] if time_str else [],
                "cinemaId": venue["cinemaId"],
                "cinema": venue["cinema"],
                "label": venue["label"],
                "url": node.get("url") or venue["url"],
            })
    return results


def scrape_hoyts(venue: dict) -> list[dict]:
    """Scrapes all HOYTS cinema pages via li.movies-list__item & .session__time."""
    html = fetch_html(venue["url"])
    soup = BeautifulSoup(html, "html.parser")
    results = []

    for item in soup.select("li.movies-list__item"):
        title_el = next(
            (
                h
                for h in item.find_all(["h1", "h2", "h3", "h4"])
                if not h.find_parent("div", class_="sessions")
            ),
            None,
        )
        title = normalize_title(title_el.get_text(" ", strip=True) if title_el else "")
        if not title:
            continue

        for block in item.select("div.sessions"):
            date_heading = block.find(["h1", "h2", "h3", "h4"])
            date_id = parse_human_date(
                date_heading.get_text(" ", strip=True) if date_heading else ""
            )
            times = []
            for el in block.select(".session__time"):
                for t in extract_times(el.get_text(" ", strip=True)):
                    if t not in times:
                        times.append(t)
            if times:
                results.append({
                    "title": title,
                    "dateId": date_id,
                    "times": times,
                    "cinemaId": venue["cinemaId"],
                    "cinema": venue["cinema"],
                    "label": venue["label"],
                    "url": venue["url"],
                })
    return results


def scrape_classic_group(venue: dict) -> list[dict]:
    """Scrapes multi-day sessions for Classic, Lido, and Cameo from /movies/<slug> pages."""
    html = fetch_html(venue["url"])
    soup = BeautifulSoup(html, "html.parser")
    results = []
    today = melb_today()

    movie_urls = sorted({
        urllib.parse.urljoin(venue["url"], a["href"])
        for a in soup.find_all("a", href=True)
        if "/movies/" in a["href"] and not a["href"].rstrip("/").endswith("/movies")
    })

    for m_url in movie_urls:
        try:
            m_html = fetch_html(m_url, timeout=20, retries=1)
        except Exception as err:
            print(f"[{venue['cinemaId']}] skip {m_url}: {err}")
            continue
        m_soup = BeautifulSoup(m_html, "html.parser")

        title = ""
        for h in m_soup.select("h1"):
            cand = normalize_title(h.get_text(" ", strip=True))
            if cand and "today's top films" not in cand.lower():
                title = cand
                break
        if not title:
            t_tag = m_soup.find("title")
            if t_tag and t_tag.string:
                cand = normalize_title(re.split(r"\s*[|\-–]\s*", t_tag.string)[0])
                if cand and "today's top films" not in cand.lower():
                    title = cand
        if not title:
            slug = m_url.rstrip("/").split("/")[-1]
            title = normalize_title(slug.replace("-", " ").title())
        if not title:
            continue

        session_lists = m_soup.select("ul.Sessions")
        if not session_lists:
            continue

        for day_offset, ul in enumerate(session_lists[:8]):
            date_id = (today + timedelta(days=day_offset)).strftime("%Y-%m-%d")
            times = []
            for t in extract_times(ul.get_text(" ", strip=True)):
                if t not in times:
                    times.append(t)
            if times:
                results.append({
                    "title": title,
                    "dateId": date_id,
                    "times": times,
                    "cinemaId": venue["cinemaId"],
                    "cinema": venue["cinema"],
                    "label": venue["label"],
                    "url": m_url,
                })
        time.sleep(0.08)

    if not results:
        today_id = today.strftime("%Y-%m-%d")
        for card in soup.select("div.Markup.Movie"):
            title = ""
            for el in card.find_all(["h1", "h2", "h3", "h4", "a"]):
                if el.find_parent("div", class_="Tickets"):
                    continue
                cand = normalize_title(el.get_text(" ", strip=True))
                if cand and len(cand) >= 2 and "today's top films" not in cand.lower():
                    title = cand
                    break
            if not title:
                continue
            times = []
            for el in card.select("div.Tickets ul.Sessions li a.sessions-link span.Time"):
                for t in extract_times(el.get_text(" ", strip=True)):
                    if t not in times:
                        times.append(t)
            if times:
                results.append({
                    "title": title,
                    "dateId": today_id,
                    "times": times,
                    "cinemaId": venue["cinemaId"],
                    "cinema": venue["cinema"],
                    "label": venue["label"],
                    "url": venue["url"],
                })
    return results


def scrape_palace(venue: dict) -> list[dict]:
    """Extracts real films & nested sessions from Palace __NEXT_DATA__ pageProps.sessions."""
    html = fetch_html(venue["url"])
    soup = BeautifulSoup(html, "html.parser")
    nd = soup.find("script", id="__NEXT_DATA__")
    results = []
    if not (nd and nd.string):
        return results

    try:
        pp = json.loads(nd.string).get("props", {}).get("pageProps", {})
    except Exception:
        return results

    for movie in pp.get("sessions") or []:
        if not isinstance(movie, dict):
            continue
        title = normalize_title(str(movie.get("title") or movie.get("name") or ""))
        if not title:
            continue

        for s in movie.get("sessions") or []:
            if not isinstance(s, dict):
                continue
            start = str(s.get("date") or s.get("showtime") or s.get("startTime") or "")
            if len(start) < 16 or ":" not in start[11:16]:
                continue

            results.append({
                "title": title,
                "dateId": start[:10],
                "times": [start[11:16]],
                "cinemaId": venue["cinemaId"],
                "cinema": venue["cinema"],
                "label": venue["label"],
                "url": venue["url"],
            })
    return results


def scrape_astor(venue: dict) -> list[dict]:
    """Scrapes Astor Theatre listings from span.extrabold time blocks."""
    html = fetch_html(venue["url"])
    soup = BeautifulSoup(html, "html.parser")
    results = []

    for sp in soup.select("span.extrabold"):
        times = extract_times(sp.get_text(" ", strip=True))
        if not times:
            continue
        container = sp.parent.parent if sp.parent else sp
        full_text = container.get_text(" ", strip=True)
        date_id = parse_human_date(full_text)

        title = ""
        m = re.search(r"\b\d{1,2}:\d{2}\s?(?:am|pm)\b\s*(.+)", full_text, flags=re.I)
        if m:
            title = normalize_title(m.group(1))
        if not title:
            continue

        results.append({
            "title": title,
            "dateId": date_id,
            "times": times,
            "cinemaId": venue["cinemaId"],
            "cinema": venue["cinema"],
            "label": venue["label"],
            "url": venue["url"],
        })
    return results


def _extract_nova_title(soup: BeautifulSoup, url: str) -> str:
    h = soup.find("h1")
    if h:
        cand = normalize_title(h.get_text(" ", strip=True))
        if cand:
            return cand
    slug = url.rstrip("/").split("/")[-1]
    return normalize_title(slug.replace("-", " ").title())


def _extract_nova_times(soup: BeautifulSoup) -> list[str]:
    scoped_nodes = soup.select(
        "[class*='session'], [class*='Session'], [class*='times'], [class*='Times'], time, [data-time]"
    )
    scoped_text = " ".join(n.get_text(" ", strip=True) for n in scoped_nodes)
    times = extract_times(scoped_text)
    if times:
        return times

    h24 = re.findall(r"\b([01]?\d|2[0-3]):([0-5]\d)\b", scoped_text)
    out = []
    for hh, mm in h24:
        hour = int(hh)
        if hour < 6:
            continue
        val = f"{hour:02d}:{mm}"
        if val not in out:
            out.append(val)
    return out


def scrape_nova(venue: dict) -> list[dict]:
    """Scrapes real multi-day session times from Cinema Nova's individual film pages."""
    index_html = fetch_html(venue["url"])
    index_soup = BeautifulSoup(index_html, "html.parser")
    film_urls = sorted({
        urllib.parse.urljoin("https://www.cinemanova.com.au", a["href"])
        for a in index_soup.find_all("a", href=True)
        if "/films/" in a["href"] and not a["href"].rstrip("/").endswith("/films")
    })

    results = []
    today_id = melb_today().strftime("%Y-%m-%d")

    for url in film_urls:
        try:
            html = fetch_html(url, timeout=20, retries=1)
        except Exception as err:
            print(f"[mel-nova] skip page {url}: {err}")
            continue
        soup = BeautifulSoup(html, "html.parser")
        title = _extract_nova_title(soup, url)
        if not title:
            continue

        blocks = soup.select("div.col-xs-12")
        current_date_id = None
        per_date_times = {}

        for blk in blocks:
            date_el = blk.select_one("div.start-times-date")
            if date_el:
                current_date_id = parse_human_date(date_el.get_text(" ", strip=True))
                per_date_times.setdefault(current_date_id, [])
                continue

            if current_date_id:
                text = blk.get_text(" ", strip=True)
                found = extract_times(text)
                if not found:
                    for hh, mm in re.findall(r"\b([01]?\d|2[0-3]):([0-5]\d)\b", text):
                        if int(hh) >= 6:
                            val = f"{int(hh):02d}:{mm}"
                            if val not in found:
                                found.append(val)
                if found:
                    bucket = per_date_times.setdefault(current_date_id, [])
                    for t in found:
                        if t not in bucket:
                            bucket.append(t)

        dated_rows = [
            (d_id, t_list)
            for d_id, t_list in per_date_times.items()
            if d_id and t_list
        ]

        if dated_rows:
            for date_id, times in dated_rows:
                results.append({
                    "title": title,
                    "dateId": date_id,
                    "times": times,
                    "cinemaId": venue["cinemaId"],
                    "cinema": venue["cinema"],
                    "label": venue["label"],
                    "url": url,
                })
        else:
            times = _extract_nova_times(soup)
            if times:
                results.append({
                    "title": title,
                    "dateId": today_id,
                    "times": times,
                    "cinemaId": venue["cinemaId"],
                    "cinema": venue["cinema"],
                    "label": venue["label"],
                    "url": url,
                })
        time.sleep(0.1)
    return results


def lookup_tmdb_meta(title: str, cache: dict) -> dict:
    if not TMDB_API_KEY:
        return {}
    key = title.lower()
    if key in cache:
        return cache[key]
    url = (
        "https://api.themoviedb.org/3/search/movie"
        f"?api_key={urllib.parse.quote(TMDB_API_KEY)}"
        f"&query={urllib.parse.quote(title)}&region=AU&language=en-AU"
    )
    try:
        req = urllib.request.Request(url, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        hit = (data.get("results") or [{}])[0]
        img = hit.get("backdrop_path") or hit.get("poster_path")
        meta = {
            "id": str(hit["id"]) if hit.get("id") else "",
            "subtitle": hit.get("release_date", ""),
            "overview": hit.get("overview", ""),
            "poster": f"https://image.tmdb.org/t/p/w1280{img}" if img else "",
        }
    except Exception:
        meta = {}
    cache[key] = meta
    return meta


def main():
    scraped_rows = []
    for venue in MELBOURNE_VENUES:
        cid = venue["cinemaId"]
        try:
            if cid == "mel-astor":
                rows = scrape_astor(venue)
            elif cid == "mel-nova":
                rows = scrape_nova(venue)
            elif cid.startswith("mel-hoyts-"):
                rows = scrape_hoyts(venue)
            elif cid in CLASSIC_GROUP_IDS:
                rows = scrape_classic_group(venue)
            elif cid in PALACE_IDS:
                rows = scrape_palace(venue)
            else:
                rows = scrape_json_ld_events(venue["url"], venue)
            print(f"[{cid}] scraped {len(rows)} sessions")
            scraped_rows.extend(rows)
        except Exception as err:
            print(f"[{cid}] skipped ({err})")

    # Group strictly real sessions by movie title -> cinemaId -> timesByDate
    today_str = melb_today().strftime("%Y-%m-%d")
    movies_map = {}
    tmdb_cache = {}
    for row in scraped_rows:
        if not row.get("times"):
            continue
        date_id = row.get("dateId", "")
        if date_id and date_id < today_str:
            continue  # Prune stale/historical dates (e.g. ACMI 2026-11-20)

        mkey = row["title"].lower()
        if mkey not in movies_map:
            meta = lookup_tmdb_meta(row["title"], tmdb_cache)
            movies_map[mkey] = {
                "id": meta.get("id") or re.sub(r"[^a-z0-9]+", "-", mkey).strip("-"),
                "title": row["title"],
                "subtitle": meta.get("subtitle", ""),
                "overview": meta.get("overview", ""),
                "city": "Melbourne",
                "poster": meta.get("poster", ""),
                "showtimes_by_cinema": {},
            }
        entry = movies_map[mkey]["showtimes_by_cinema"].setdefault(
            row["cinemaId"],
            {
                "cinemaId": row["cinemaId"],
                "cinema": row["cinema"],
                "label": row["label"],
                "url": row["url"],
                "times": [],
                "timesByDate": {},
            },
        )
        for t in row["times"]:
            if t not in entry["times"]:
                entry["times"].append(t)
        if date_id:
            bucket = entry["timesByDate"].setdefault(date_id, [])
            for t in row["times"]:
                if t not in bucket:
                    bucket.append(t)

    melbourne_movies = []
    for m in movies_map.values():
        showtimes = [
            s for s in m.pop("showtimes_by_cinema").values() if s.get("times")
        ]
        if showtimes:
            m["showtimes"] = showtimes
            melbourne_movies.append(m)

    # Top-level venue status summary for Amity Option D badges
    venue_statuses = []
    for venue in MELBOURNE_VENUES:
        cid = venue["cinemaId"]
        live_movies = sum(
            1
            for m in melbourne_movies
            for s in m.get("showtimes", [])
            if s.get("cinemaId") == cid and s.get("times")
        )
        venue_statuses.append({
            "cinemaId": cid,
            "cinema": venue["cinema"],
            "label": venue["label"],
            "url": venue["url"],
            "liveMovies": live_movies,
            "status": "live" if live_movies > 0 else "unavailable",
        })

    output = {
        "updatedAt": melb_today().isoformat(),
        "timezone": "Australia/Melbourne",
        "cities": {
            "Melbourne": melbourne_movies,
        },
        "venueStatuses": venue_statuses,
    }

    with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    print(
        f"Saved {OUTPUT_PATH}: {len(melbourne_movies)} movies across "
        f"{sum(1 for v in venue_statuses if v['liveMovies'] > 0)}/{len(venue_statuses)} live cinemas"
    )


if __name__ == "__main__":
    main()
