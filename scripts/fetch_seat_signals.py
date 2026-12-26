import json
import random
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone

SHOWTIMES_PATH = "showtimes.json"
VALID_SIGNALS = {"seats_open", "filling_fast", "nearly_full", "sold_out", "unknown"}

HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; AmityAU/1.0; +https://github.com/dpsandler/amity-showtimes-live)",
    "Accept": "text/html,application/json;q=0.9,*/*;q=0.8",
}

def probe_venue_signal(venue_id: str, url: str) -> str:
    """Best-effort probe for a venue booking/session page. Always safe to return 'unknown'."""
    if not url:
        return "unknown"
    try:
        req = urllib.request.Request(url, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=8) as resp:
            if resp.status != 200:
                return "unknown"
            body = resp.read(65536).decode("utf-8", errors="ignore").lower()
            # Only inspect explicit markers if a page actually exposes them; otherwise stay honest.
            if "sold out" in body or "session sold out" in body:
                return "sold_out"
            if "selling fast" in body or "limited seats" in body or "few seats left" in body:
                return "filling_fast"
            return "unknown"
    except (urllib.error.URLError, TimeoutError, ValueError):
        return "unknown"

def main():
    with open(SHOWTIMES_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)

    movies = (
        data.get("cities", {}).get("melbourne")
        or data.get("cities", {}).get("Melbourne")
        or data.get("movies")
        or []
    )

    cache = {}
    now_iso = datetime.now(timezone.utc).isoformat()

    for movie in movies:
        for st in movie.get("showtimes") or []:
            cinema_id = st.get("cinemaId") or st.get("cinema") or ""
            url = (st.get("url") or "").strip()
            cache_key = f"{cinema_id}|{url}"

            if cache_key not in cache:
                signal = probe_venue_signal(cinema_id, url)
                cache[cache_key] = signal if signal in VALID_SIGNALS else "unknown"
                time.sleep(random.uniform(0.35, 0.9))

            # Preserve a prior non-unknown signal if the current probe is blocked/unknown
            prev_signal = st.get("seatSignal")
            new_signal = cache[cache_key]
            if new_signal == "unknown" and prev_signal in VALID_SIGNALS and prev_signal != "unknown":
                st["seatSignal"] = prev_signal
            else:
                st["seatSignal"] = new_signal
            st["seatSignalUpdatedAt"] = now_iso

    with open(SHOWTIMES_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

if __name__ == "__main__":
    main()
