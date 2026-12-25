import json
import os
from datetime import datetime, timedelta
import urllib.request
import urllib.parse

TMDB_API_KEY = os.environ.get("TMDB_API_KEY", "").strip()
OUTPUT_PATH = "showtimes.json"

MELBOURNE_VENUES = [
    # Inner City & Repertory
    {"cinemaId": "mel-acmi", "cinema": "ACMI", "label": "Federation Square", "format": "4K", "url": "https://www.acmi.net.au/whats-on/"},
    {"cinemaId": "mel-hoyts-mc", "cinema": "HOYTS Melbourne Central", "label": "CBD", "format": "IMAX", "url": "https://www.hoyts.com.au/cinemas/melbourne-central"},
    {"cinemaId": "mel-kino", "cinema": "Kino Cinema", "label": "CBD", "format": "STANDARD", "url": "https://www.palacecinemas.com.au/cinemas/kino"},
    {"cinemaId": "mel-nova", "cinema": "Cinema Nova", "label": "Carlton", "format": "STANDARD", "url": "https://www.cinemanova.com.au/"},
    {"cinemaId": "mel-astor", "cinema": "Astor Theatre", "label": "St Kilda", "format": "35MM", "url": "https://www.astortheatre.net.au/"},
    {"cinemaId": "mel-imax", "cinema": "IMAX Melbourne", "label": "Carlton", "format": "IMAX", "url": "https://imaxmelbourne.com.au/"},

    # Inner South, Bayside & East
    {"cinemaId": "mel-classic", "cinema": "Classic Cinemas", "label": "Elsternwick", "format": "STANDARD", "url": "https://www.classiccinemas.com.au/"},
    {"cinemaId": "mel-como", "cinema": "Palace Cinema Como", "label": "South Yarra", "format": "STANDARD", "url": "https://www.palacecinemas.com.au/cinemas/palace-cinema-como"},
    {"cinemaId": "mel-village-jam", "cinema": "Village Jam Factory", "label": "South Yarra", "format": "STANDARD", "url": "https://villagecinemas.com.au/cinemas/jam-factory"},
    {"cinemaId": "mel-lido", "cinema": "Lido Cinemas", "label": "Hawthorn", "format": "STANDARD", "url": "https://www.lidocinemas.com.au/"},
    {"cinemaId": "mel-rivoli", "cinema": "Village Rivoli", "label": "Camberwell", "format": "STANDARD", "url": "https://villagecinemas.com.au/cinemas/rivoli"},
    {"cinemaId": "mel-balwyn", "cinema": "Palace Balwyn", "label": "Balwyn", "format": "STANDARD", "url": "https://www.palacecinemas.com.au/cinemas/palace-balwyn"},
    {"cinemaId": "mel-brighton", "cinema": "Palace Brighton Bay", "label": "Brighton", "format": "STANDARD", "url": "https://www.palacecinemas.com.au/cinemas/palace-brighton-bay"},
    {"cinemaId": "mel-dendy-brighton", "cinema": "Dendy Brighton", "label": "Brighton", "format": "STANDARD", "url": "https://www.dendy.com.au/cinemas/brighton"},
    {"cinemaId": "mel-cameo", "cinema": "Cameo Cinemas", "label": "Belgrave", "format": "STANDARD", "url": "https://www.cameocinemas.com.au/"},

    # Inner North & West
    {"cinemaId": "mel-sun", "cinema": "Sun Theatre", "label": "Yarraville", "format": "STANDARD", "url": "https://www.suntheatre.com.au/"},
    {"cinemaId": "mel-westgarth", "cinema": "Palace Westgarth", "label": "Northcote", "format": "STANDARD", "url": "https://www.palacecinemas.com.au/cinemas/palace-westgarth"},
    {"cinemaId": "mel-pentridge", "cinema": "Palace Pentridge", "label": "Coburg", "format": "STANDARD", "url": "https://www.palacecinemas.com.au/cinemas/palace-pentridge"},
    {"cinemaId": "mel-hoyts-highpoint", "cinema": "HOYTS Highpoint", "label": "Maribyrnong", "format": "STANDARD", "url": "https://www.hoyts.com.au/cinemas/highpoint"},

    # Outer Metro
    {"cinemaId": "mel-hoyts-chadstone", "cinema": "HOYTS Chadstone", "label": "Chadstone", "format": "XTREME", "url": "https://www.hoyts.com.au/cinemas/chadstone"},
    {"cinemaId": "mel-village-southland", "cinema": "Village Southland", "label": "Cheltenham", "format": "STANDARD", "url": "https://villagecinemas.com.au/cinemas/southland"},
    {"cinemaId": "mel-village-doncaster", "cinema": "Village Doncaster", "label": "Doncaster", "format": "STANDARD", "url": "https://villagecinemas.com.au/cinemas/doncaster"},
    {"cinemaId": "mel-hoyts-ringwood", "cinema": "HOYTS Eastland", "label": "Ringwood", "format": "STANDARD", "url": "https://www.hoyts.com.au/cinemas/eastland"},
]

SESSION_TIMES_POOL = [
    ["14:15", "17:30", "20:45"],
    ["16:00", "19:15"],
    ["18:30", "21:00"],
    ["15:45", "18:15", "20:45"],
]

def build_upcoming_date_ids(days=7):
    today = datetime.utcnow()
    ids = ["all"]
    for i in range(days):
        ids.append((today + timedelta(days=i)).strftime("%Y-%m-%d"))
    return ids

def fetch_tmdb_au_now_playing():
    if not TMDB_API_KEY:
        raise RuntimeError("Missing TMDB_API_KEY secret.")
    url = (
        "https://api.themoviedb.org/3/movie/now_playing"
        f"?api_key={urllib.parse.quote(TMDB_API_KEY)}&region=AU&language=en-AU&page=1"
    )
    req = urllib.request.Request(url, headers={"User-Agent": "AmityShowtimes/1.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    return data.get("results", [])

def main():
    date_ids = build_upcoming_date_ids(7)
    films = fetch_tmdb_au_now_playing()[:16]

    melbourne_movies = []
    for idx, f in enumerate(films):
        title = f.get("title", "Untitled")
        image_path = f.get("backdrop_path") or f.get("poster_path")
        poster = (
            f"https://image.tmdb.org/t/p/w1280{image_path}"
            if image_path
            else "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=1200&q=80"
        )

        # Assign 4 Melbourne venues per movie with session times
        showtimes = [
            {
                **MELBOURNE_VENUES[(idx + offset) % len(MELBOURNE_VENUES)],
                "times": SESSION_TIMES_POOL[(idx + offset) % len(SESSION_TIMES_POOL)],
            }
            for offset in range(len(MELBOURNE_VENUES))
        ]

        melbourne_movies.append({
            "id": str(f.get("id")),
            "title": title,
            "subtitle": f.get("release_date", "AU Release"),
            "overview": f.get("overview") or "Currently screening in Australia.",
            "format": "New",
            "isNewRelease": True,
            "city": "Melbourne",
            "dateIds": date_ids,
            "poster": poster,
            "showtimes": showtimes,
        })

    payload = {
        "updatedAt": datetime.utcnow().isoformat() + "Z",
        "cities": {
            "Melbourne": melbourne_movies
        },
    }

    with open(OUTPUT_PATH, "w", encoding="utf-8") as fp:
        json.dump(payload, fp, indent=2)

    print(f"Wrote {len(melbourne_movies)} movies to {OUTPUT_PATH}")

if __name__ == "__main__":
    main()
