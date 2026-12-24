import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  TouchableOpacity,
  Switch,
  TextInput,
  StatusBar,
  Modal,
  Image,
  ImageBackground,
  ActivityIndicator,
  Platform,
} from 'react-native';

// Optional (Recommended for crisp HD stills): Paste your free TMDB v3 API Key
const TMDB_API_KEY = '';

// Option A: Raw GitHub URL to your automated showtimes.json (recommended free path)
const SHOWTIMES_JSON_URL = '';

// Option B: MovieGlu credentials (from your MovieGlu API email)
const MOVIEGLU_CONFIG = {
  client: '',
  apiKey: '',
  authorization: '',
  territory: 'AU', // or 'XX' for Sandbox
  geolocation: {
    Melbourne: '-37.8136;144.9631',
    Sydney: '-33.8688;151.2093',
    Brisbane: '-27.4705;153.0260',
    Perth: '-31.9505;115.8605',
    Adelaide: '-34.9285;138.6007',
  },
};

// Archival Print & Metrograph-inspired palette
const COLORS = {
  paper: '#F4F0E8',
  paperSoft: '#ECE6DA',
  pillBg: '#E4DDD0',
  ink: '#171512',
  inkMuted: '#5C574F',
  inkDim: '#8A8378',
  rule: '#D4CCC0',
  vermilion: '#B83A2D',
  white: '#FFFFFF',
};

const DISPLAY_FONT = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'Georgia',
});

const MONO = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

const CITIES = ['Melbourne', 'Sydney', 'Brisbane', 'Perth', 'Adelaide'];
const FORMAT_FILTERS = ['All', 'New', '35mm', 'IMAX', 'Q&A'];

// Generates ALL + the next 7 real calendar days dynamically from today
function buildUpcomingDates(days = 7) {
  const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const list = [{ id: 'all', day: 'ALL', date: 'Any' }];
  const now = new Date();

  for (let i = 0; i < days; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    list.push({
      id: `${yyyy}-${mm}-${dd}`,
      day: i === 0 ? 'TODAY' : dayNames[d.getDay()],
      date: String(d.getDate()),
    });
  }
  return list;
}

const DATES = buildUpcomingDates(7);

const CINEMAS_BY_CITY = {
  Melbourne: [
    { id: 'mel-astor', name: 'Astor Theatre', suburb: 'St Kilda', type: 'Indie' },
    { id: 'mel-acmi', name: 'ACMI', suburb: 'Federation Square', type: 'Indie' },
    { id: 'mel-nova', name: 'Cinema Nova', suburb: 'Carlton', type: 'Indie' },
    { id: 'mel-sun', name: 'Sun Theatre', suburb: 'Yarraville', type: 'Indie' },
    { id: 'mel-lido', name: 'Lido Cinemas', suburb: 'Hawthorn', type: 'Indie' },
    { id: 'mel-hoyts-mc', name: 'HOYTS Melbourne Central', suburb: 'CBD', type: 'Major' },
    { id: 'mel-village-jam', name: 'Village Jam Factory', suburb: 'South Yarra', type: 'Major' },
  ],
  Sydney: [
    { id: 'syd-ritz', name: 'Ritz Cinemas', suburb: 'Randwick', type: 'Indie' },
    { id: 'syd-golden-age', name: 'Golden Age Cinema', suburb: 'Surry Hills', type: 'Indie' },
    { id: 'syd-dendy-newtown', name: 'Dendy Cinemas', suburb: 'Newtown', type: 'Indie' },
    { id: 'syd-palace-central', name: 'Palace Central', suburb: 'Chippendale', type: 'Indie' },
    { id: 'syd-event-gs', name: 'Event Cinemas George St', suburb: 'CBD', type: 'Major' },
  ],
  Brisbane: [
    { id: 'bne-palace-james', name: 'Palace James Street', suburb: 'Fortitude Valley', type: 'Indie' },
    { id: 'bne-dendy-coorparoo', name: 'Dendy Coorparoo', suburb: 'Coorparoo', type: 'Indie' },
    { id: 'bne-event-myer', name: 'Event Cinemas Myer Centre', suburb: 'CBD', type: 'Major' },
  ],
  Perth: [
    { id: 'per-luna', name: 'Luna Palace Cinemas', suburb: 'Leederville', type: 'Indie' },
    { id: 'per-windsor', name: 'Windsor Cinema', suburb: 'Nedlands', type: 'Indie' },
    { id: 'per-event-innaloo', name: 'Event Cinemas Innaloo', suburb: 'Innaloo', type: 'Major' },
  ],
  Adelaide: [
    { id: 'adl-palace-nova', name: 'Palace Nova Eastend', suburb: 'CBD', type: 'Indie' },
    { id: 'adl-piccadilly', name: 'Piccadilly Cinema', suburb: 'North Adelaide', type: 'Indie' },
    { id: 'adl-event-marion', name: 'Event Cinemas Marion', suburb: 'Oaklands Park', type: 'Major' },
  ],
};

const SAMPLE_TIMES_POOL = [
  ['4:15', '7:30', '9:45'],
  ['5:00', '8:15'],
  ['6:30', '9:00'],
  ['3:45', '6:15', '8:45'],
];

const FALLBACK_MOVIES = [
  {
    id: 'f1',
    title: 'Dune: Part Three',
    subtitle: 'Denis Villeneuve · 155 min',
    overview: 'New theatrical release playing in large format across major Australian cinemas.',
    format: 'IMAX',
    isNewRelease: true,
    city: 'Melbourne',
    dateIds: DATES.map((d) => d.id),
    poster: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=1200&q=80',
    showtimes: [
      { cinemaId: 'mel-hoyts-mc', cinema: 'HOYTS Melbourne Central', label: 'CBD', format: 'IMAX', times: ['4:15', '7:30', '9:45'] },
      { cinemaId: 'mel-village-jam', cinema: 'Village Jam Factory', label: 'South Yarra', format: 'STANDARD', times: ['5:00', '8:15'] },
      { cinemaId: 'mel-nova', cinema: 'Cinema Nova', label: 'Carlton', format: '35MM', times: ['6:30', '9:00'] },
    ],
  },
  {
    id: 'f2',
    title: 'In the Mood for Love',
    subtitle: 'Wong Kar-wai · 98 min',
    overview: 'Rare archival 35mm print screening presented in its original aspect ratio.',
    format: '35mm',
    isNewRelease: false,
    city: 'Melbourne',
    dateIds: DATES.map((d) => d.id),
    poster: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=1200&q=80',
    showtimes: [
      { cinemaId: 'mel-astor', cinema: 'Astor Theatre', label: 'St Kilda', format: '35MM', times: ['7:30', '9:15'] },
      { cinemaId: 'mel-acmi', cinema: 'ACMI', label: 'Fed Square', format: '4K', times: ['6:00'] },
    ],
  },
  {
    id: 'f3',
    title: 'Parasite',
    subtitle: 'Bong Joon-ho · 132 min',
    overview: 'Special screening with a post-film critic panel discussion.',
    format: 'Q&A',
    isNewRelease: false,
    city: 'Melbourne',
    dateIds: DATES.map((d) => d.id),
    poster: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=1200&q=80',
    showtimes: [
      { cinemaId: 'mel-acmi', cinema: 'ACMI', label: 'Fed Square', format: 'Q&A', times: ['6:00'] },
      { cinemaId: 'mel-nova', cinema: 'Cinema Nova', label: 'Carlton', format: 'STANDARD', times: ['8:30'] },
    ],
  },
];

const SAMPLE_EVENTS = [
  {
    id: 'e1',
    title: '35mm Summer Noir Season',
    venue: 'Astor Theatre, St Kilda',
    city: 'Melbourne',
    dateLabel: 'Running Now',
    tag: 'SEASON',
    poster: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=1200&q=80',
  },
  {
    id: 'e2',
    title: 'Wong Kar-wai Retrospective',
    venue: 'ACMI, Federation Square',
    city: 'Melbourne',
    dateLabel: 'Starts Boxing Day',
    tag: 'RETROSPECTIVE',
    poster: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=1200&q=80',
  },
  {
    id: 'e3',
    title: 'Midnight 35mm Double Feature',
    venue: 'Ritz Cinemas, Randwick',
    city: 'Sydney',
    dateLabel: 'Fri · 9:30 PM',
    tag: 'SPECIAL EVENT',
    poster: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=1200&q=80',
  },
];

function getMovieGluHeaders(city) {
  return {
    client: MOVIEGLU_CONFIG.client,
    'x-api-key': MOVIEGLU_CONFIG.apiKey,
    authorization: MOVIEGLU_CONFIG.authorization,
    territory: MOVIEGLU_CONFIG.territory,
    'api-version': 'v200',
    geolocation: MOVIEGLU_CONFIG.geolocation[city] || '-37.8136;144.9631',
    'device-datetime': new Date().toISOString().split('.')[0] + '.000Z',
  };
}

function getMovieGluFallbackImage(film) {
  const still =
    film.images?.still?.['1']?.medium?.film_image ||
    film.images?.still?.['1']?.film_image;
  const poster =
    film.images?.poster?.['1']?.medium?.film_image ||
    film.images?.poster?.['1']?.film_image;
  return still || poster || FALLBACK_MOVIES[0].poster;
}

// Optional HD artwork upgrade via TMDB search when TMDB_API_KEY is filled in
async function fetchTMDBBackdropByTitle(title) {
  if (!TMDB_API_KEY || !title) return null;
  try {
    const res = await fetch(
      `https://api.themoviedb.org/3/search/movie?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(
        title
      )}&language=en-AU`
    );
    if (!res.ok) return null;
    const data = await res.json();
    const match = data.results?.[0];
    if (!match) return null;
    const path = match.backdrop_path || match.poster_path;
    return path ? `https://image.tmdb.org/t/p/w1280${path}` : null;
  } catch {
    return null;
  }
}

// Parse all showing formats safely (Standard, IMAX, 3D, etc.)
function parseMovieGluShowings(showingsObj) {
  if (!showingsObj || typeof showingsObj !== 'object') {
    return { format: 'STANDARD', times: [] };
  }
  const keys = Object.keys(showingsObj);
  if (keys.length === 0) return { format: 'STANDARD', times: [] };

  const primaryFormat = keys.includes('Standard') ? 'Standard' : keys[0];
  const collected = [];
  keys.forEach((k) => {
    const list = showingsObj[k]?.times || [];
    list.forEach((t) => {
      if (t?.start_time && !collected.includes(t.start_time)) {
        collected.push(t.start_time);
      }
    });
  });

  return {
    format: primaryFormat.toUpperCase(),
    times: collected.slice(0, 6),
  };
}

async function fetchShowtimesFromJSON(city) {
  if (!SHOWTIMES_JSON_URL) return null;
  const res = await fetch(SHOWTIMES_JSON_URL);
  if (!res.ok) return null;
  const data = await res.json();
  return data.cities?.[city] || null;
}

async function fetchMovieShowtimesByDate(filmId, dateId, city) {
  if (!MOVIEGLU_CONFIG.apiKey || !MOVIEGLU_CONFIG.client) {
    return { error: null, cinemas: [] };
  }

  const queryDate =
    dateId === 'all' ? new Date().toISOString().split('T')[0] : dateId;

  const url = `https://api-gate2.movieglu.com/filmShowTimes/?film_id=${filmId}&date=${queryDate}`;
  const res = await fetch(url, { headers: getMovieGluHeaders(city) });

  if (!res.ok) {
    return { error: `MovieGlu HTTP ${res.status}`, cinemas: [] };
  }

  const data = await res.json();
  const parsed = (data.cinemas || []).slice(0, 10).map((c) => {
    const { format, times } = parseMovieGluShowings(c.showings);
    return {
      cinemaId: String(c.cinema_id),
      cinema: c.cinema_name,
      label: typeof c.distance === 'number' ? `${c.distance.toFixed(1)} km` : city,
      format,
      times: times.length > 0 ? times : [],
    };
  });

  return { error: null, cinemas: parsed };
}

async function fetchShowtimesFromMovieGlu(city, dateId) {
  if (!MOVIEGLU_CONFIG.apiKey || !MOVIEGLU_CONFIG.client) {
    return { error: null, movies: null };
  }

  // Pull up to 20 movies currently showing
  const res = await fetch(
    `https://api-gate2.movieglu.com/filmsNowShowing/?n=20`,
    { headers: getMovieGluHeaders(city) }
  );

  if (!res.ok) {
    return {
      error: `MovieGlu filmsNowShowing HTTP ${res.status}`,
      movies: null,
    };
  }

  const data = await res.json();
  const films = data.films || [];

  // Pull live showtimes + HD TMDB stills for the feed
  const enriched = await Promise.all(
    films.map(async (f, idx) => {
      const filmId = String(f.film_id);

      // Fetch TMDB w1280 still if key is present; otherwise use MovieGlu's image
      const hdImage = await fetchTMDBBackdropByTitle(f.film_name);

      // Preload live showtimes on the homepage for the first 8 movies
      let showtimes = [];
      if (idx < 8) {
        try {
          const result = await fetchMovieShowtimesByDate(filmId, dateId, city);
          if (result.cinemas.length > 0) {
            showtimes = result.cinemas;
          }
        } catch (err) {
          console.log(`Showtime fetch failed for ${f.film_name}:`, err);
        }
      }

      return {
        id: filmId,
        title: f.film_name,
        subtitle: `${f.age_rating?.[0]?.rating || 'Now Showing'}`,
        overview: f.synopsis_long || 'Currently showing in Australian cinemas.',
        format: f.film_name.toLowerCase().includes('imax') ? 'IMAX' : 'New',
        isNewRelease: true,
        city,
        dateIds: DATES.map((d) => d.id),
        poster: hdImage || getMovieGluFallbackImage(f),
        showtimes:
          showtimes.length > 0
            ? showtimes
            : [
                {
                  cinemaId: 'tap',
                  cinema: 'Tap film to load session times',
                  label: '',
                  format: '',
                  times: [],
                },
              ],
      };
    })
  );

  return { error: null, movies: enriched };
}

async function fetchNearbyCinemas(city) {
  if (!MOVIEGLU_CONFIG.apiKey || !MOVIEGLU_CONFIG.client) return null;
  // Increased from 10 to 40 so all nearby Melbourne cinemas show up
  const res = await fetch('https://api-gate2.movieglu.com/cinemasNearby/?n=40', {
    headers: getMovieGluHeaders(city),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return (data.cinemas || []).map((c) => ({
    id: String(c.cinema_id),
    name: c.cinema_name,
    suburb: c.address || city,
    distance: typeof c.distance === 'number' ? `${c.distance.toFixed(1)} km` : '',
  }));
}

async function fetchCinemaSchedule(cinemaId, dateId, city) {
  if (!MOVIEGLU_CONFIG.apiKey || !MOVIEGLU_CONFIG.client) return [];
  const queryDate =
    dateId === 'all' ? new Date().toISOString().split('T')[0] : dateId;

  const url = `https://api-gate2.movieglu.com/cinemaShowTimes/?cinema_id=${cinemaId}&date=${queryDate}`;
  const res = await fetch(url, { headers: getMovieGluHeaders(city) });
  if (!res.ok) return [];
  const data = await res.json();

  return (data.films || []).map((f) => {
    const { times } = parseMovieGluShowings(f.showings);
    return {
      id: String(f.film_id),
      title: f.film_name,
      poster: getMovieGluFallbackImage(f),
      times,
    };
  });
}

export default function App() {
  const [activeTab, setActiveTab] = useState('movies');
  const [selectedCity, setSelectedCity] = useState('Melbourne');
  const [selectedDate, setSelectedDate] = useState('all');
  const [modalDate, setModalDate] = useState('all');
  const [selectedFormat, setSelectedFormat] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedMovie, setSelectedMovie] = useState(null);
  const [savedAlerts, setSavedAlerts] = useState({});
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [movies, setMovies] = useState(FALLBACK_MOVIES);
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [loadingTimes, setLoadingTimes] = useState(false);
  const [feedNotice, setFeedNotice] = useState(null);
  const [modalNotice, setModalNotice] = useState(null);
  const [usingLiveTMDB, setUsingLiveTMDB] = useState(false);

  const [liveCinemas, setLiveCinemas] = useState([]);
  const [selectedCinema, setSelectedCinema] = useState(null);
  const [cinemaSchedule, setCinemaSchedule] = useState([]);
  const [cinemaDate, setCinemaDate] = useState(DATES[1]?.id || 'all');
  const [loadingCinemaSchedule, setLoadingCinemaSchedule] = useState(false);

  const [followedIds, setFollowedIds] = useState({
    'mel-astor': true,
    'mel-acmi': true,
    'mel-nova': true,
    'mel-hoyts-mc': true,
    'mel-village-jam': true,
    'syd-golden-age': true,
    'syd-ritz': true,
    'syd-event-gs': true,
  });

  useEffect(() => {
    let cancelled = false;

    async function loadFeed() {
      setLoadingFeed(true);
      setFeedNotice(null);
      try {
        // 1. Try raw GitHub showtimes.json first
        const jsonMovies = await fetchShowtimesFromJSON(selectedCity);
        if (!cancelled && jsonMovies && jsonMovies.length > 0) {
          setMovies(jsonMovies);
          setUsingLiveTMDB(false);
          return;
        }

        // 2. Otherwise try MovieGlu API
        if (MOVIEGLU_CONFIG.apiKey && MOVIEGLU_CONFIG.client) {
          const mgResult = await fetchShowtimesFromMovieGlu(
            selectedCity,
            selectedDate
          );
          if (!cancelled) {
            if (mgResult.error) {
              setFeedNotice(mgResult.error);
            } else if (mgResult.movies && mgResult.movies.length > 0) {
              setMovies(mgResult.movies);
              setUsingLiveTMDB(false);
              return;
            }
          }
        }

        // 3. Otherwise fall back to live TMDB AU Now Playing
        if (!TMDB_API_KEY) return;
        const res = await fetch(
          `https://api.themoviedb.org/3/movie/now_playing?api_key=${TMDB_API_KEY}&region=AU&language=en-AU&page=1`
        );
        const data = await res.json();
        if (!cancelled && Array.isArray(data.results) && data.results.length > 0) {
          const cityVenues = CINEMAS_BY_CITY[selectedCity];
          const mapped = data.results.slice(0, 16).map((film, idx) => {
            const firstVenue = cityVenues[idx % cityVenues.length];
            const secondVenue = cityVenues[(idx + 1) % cityVenues.length];
            const imagePath = film.backdrop_path || film.poster_path;
            return {
              id: String(film.id),
              title: film.title,
              subtitle: 'AU Theatrical Release',
              overview: film.overview || 'Currently playing in Australian cinemas.',
              format: idx % 3 === 0 ? 'IMAX' : 'New',
              isNewRelease: true,
              city: selectedCity,
              dateIds: DATES.map((d) => d.id),
              poster: imagePath
                ? `https://image.tmdb.org/t/p/w1280${imagePath}`
                : FALLBACK_MOVIES[0].poster,
              showtimes: [
                {
                  cinemaId: firstVenue.id,
                  cinema: firstVenue.name,
                  label: firstVenue.suburb,
                  format: 'STANDARD',
                  times: SAMPLE_TIMES_POOL[idx % SAMPLE_TIMES_POOL.length],
                },
                {
                  cinemaId: secondVenue.id,
                  cinema: secondVenue.name,
                  label: secondVenue.suburb,
                  format: 'STANDARD',
                  times: SAMPLE_TIMES_POOL[(idx + 1) % SAMPLE_TIMES_POOL.length],
                },
              ],
            };
          });
          setMovies(mapped);
          setUsingLiveTMDB(true);
        }
      } catch (err) {
        if (!cancelled) setFeedNotice('Network error loading feed');
      } finally {
        if (!cancelled) setLoadingFeed(false);
      }
    }

    loadFeed();
    return () => {
      cancelled = true;
    };
  }, [selectedCity, selectedDate]);

  useEffect(() => {
    if (activeTab !== 'cinemas') return;
    if (!MOVIEGLU_CONFIG.apiKey || !MOVIEGLU_CONFIG.client) {
      setLiveCinemas(CINEMAS_BY_CITY[selectedCity]);
      return;
    }

    let cancelled = false;
    async function loadVenues() {
      const nearby = await fetchNearbyCinemas(selectedCity);
      if (!cancelled) {
        setLiveCinemas(
          nearby && nearby.length > 0 ? nearby : CINEMAS_BY_CITY[selectedCity]
        );
      }
    }
    loadVenues();
    return () => {
      cancelled = true;
    };
  }, [activeTab, selectedCity]);

  const openCinemaSchedule = async (cinema, dateOverride = null) => {
    const targetDate = dateOverride || cinemaDate;
    setSelectedCinema(cinema);
    setCinemaDate(targetDate);

    if (!MOVIEGLU_CONFIG.apiKey || !MOVIEGLU_CONFIG.client) {
      setCinemaSchedule(
        FALLBACK_MOVIES.map((m) => ({
          id: m.id,
          title: m.title,
          poster: m.poster,
          times: m.showtimes[0]?.times || ['7:30'],
        }))
      );
      return;
    }

    setLoadingCinemaSchedule(true);
    try {
      const films = await fetchCinemaSchedule(cinema.id, targetDate, selectedCity);
      setCinemaSchedule(films || []);
    } catch {
      setCinemaSchedule([]);
    } finally {
      setLoadingCinemaSchedule(false);
    }
  };

  const openMovieWithLiveTimes = async (movie, dateOverride = null) => {
    const targetDate = dateOverride || selectedDate;
    setModalDate(targetDate);
    setModalNotice(null);
    setSelectedMovie(movie);

    if (!MOVIEGLU_CONFIG.apiKey || !MOVIEGLU_CONFIG.client) return;

    setLoadingTimes(true);
    try {
      const result = await fetchMovieShowtimesByDate(
        movie.id,
        targetDate,
        selectedCity
      );
      if (result.error) {
        setModalNotice(result.error);
      }
      setSelectedMovie((prev) =>
        prev && prev.id === movie.id
          ? {
              ...prev,
              showtimes: result.cinemas.length > 0 ? result.cinemas : [],
            }
          : prev
      );
    } catch {
      setModalNotice('Could not reach MovieGlu for showtimes.');
    } finally {
      setLoadingTimes(false);
    }
  };

  const toggleCinema = (id) => {
    setFollowedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleMovieAlert = (id) => {
    setSavedAlerts((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const cityCinemas = CINEMAS_BY_CITY[selectedCity];
  const indieCinemas = cityCinemas.filter((c) => c.type === 'Indie');
  const majorCinemas = cityCinemas.filter((c) => c.type === 'Major');
  const followedCount = cityCinemas.filter((c) => followedIds[c.id]).length;

  const filteredMovies = movies.filter((m) => {
    const matchesFormat =
      selectedFormat === 'All' ||
      (selectedFormat === 'New' && m.isNewRelease) ||
      m.format === selectedFormat;
    const matchesDate = selectedDate === 'all' || m.dateIds.includes(selectedDate);
    const matchesSearch =
      !searchQuery.trim() ||
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.showtimes.some((s) =>
        s.cinema.toLowerCase().includes(searchQuery.toLowerCase())
      );
    return matchesFormat && matchesDate && matchesSearch;
  });

  const cityEvents = SAMPLE_EVENTS.filter((e) => e.city === selectedCity);

  const renderSettingsCinemaRow = (cinema) => {
    const active = !!followedIds[cinema.id];
    return (
      <View key={cinema.id} style={styles.settingsRow}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <Text style={styles.settingsCinemaName}>{cinema.name}</Text>
          <Text style={styles.settingsCinemaSuburb}>{cinema.suburb}</Text>
        </View>
        <Switch
          value={active}
          onValueChange={() => toggleCinema(cinema.id)}
          trackColor={{ false: COLORS.rule, true: COLORS.ink }}
          thumbColor={active ? COLORS.paper : COLORS.white}
        />
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.paper} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brandWordmark}>Amity</Text>
          <Text style={styles.headerTagline}>
            {activeTab === 'movies' &&
              (usingLiveTMDB
                ? 'A Journal of AU Releases'
                : 'A Journal of Screenings & Repertory Cinema')}
            {activeTab === 'cinemas' && 'Individual Cinema Programs'}
            {activeTab === 'events' && 'Seasons & Special Screenings'}
          </Text>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity onPress={() => setSettingsOpen(true)}>
            <Text style={styles.cityLabel}>{selectedCity.toUpperCase()}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setSettingsOpen(true)}
            style={styles.gearBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.gearIcon}>⚙</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.hairline} />

      {/* Body */}
      <View style={styles.body}>
        {activeTab === 'movies' && (
          <View style={{ flex: 1 }}>
            {/* Date Strip */}
            <View style={styles.dateStripWrap}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 18 }}
              >
                {DATES.map((d, idx) => {
                  const active = d.id === selectedDate;
                  return (
                    <TouchableOpacity
                      key={d.id}
                      onPress={() => setSelectedDate(d.id)}
                      style={[
                        styles.dateItem,
                        idx < DATES.length - 1 && styles.dateDivider,
                      ]}
                    >
                      <Text style={styles.dateDay}>{d.day}</Text>
                      <Text style={[styles.dateNum, active && styles.dateNumActive]}>
                        {d.date}
                      </Text>
                      {active && <View style={styles.dateUnderline} />}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.hairline} />

            {/* Filter Chips as Buttons (no brackets) */}
            <View style={styles.formatRowWrap}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingHorizontal: 18 }}
              >
                {FORMAT_FILTERS.map((fmt) => {
                  const active = fmt === selectedFormat;
                  return (
                    <TouchableOpacity
                      key={fmt}
                      onPress={() => setSelectedFormat(fmt)}
                      style={[
                        styles.filterBtn,
                        active && styles.filterBtnActive,
                      ]}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.filterBtnText,
                          active && styles.filterBtnTextActive,
                        ]}
                      >
                        {fmt}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Search */}
            <View style={{ paddingHorizontal: 18, marginBottom: 8 }}>
              <TextInput
                style={styles.searchInput}
                placeholder="Search title or cinema..."
                placeholderTextColor={COLORS.inkDim}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            {feedNotice && (
              <View style={styles.noticeBanner}>
                <Text style={styles.noticeText}>API Notice: {feedNotice}</Text>
              </View>
            )}

            {loadingFeed ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator color={COLORS.ink} />
                <Text style={styles.mutedText}>Loading live screenings...</Text>
              </View>
            ) : filteredMovies.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>No screenings listed</Text>
                <Text style={styles.mutedText}>
                  Try clearing your search or selecting ALL in the date strip.
                </Text>
              </View>
            ) : (
              <FlatList
                data={filteredMovies}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                  paddingHorizontal: 18,
                  paddingBottom: 92,
                }}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => openMovieWithLiveTimes(item)}
                    style={styles.filmEntry}
                  >
                    <ImageBackground
                      source={{ uri: item.poster }}
                      style={styles.heroStill}
                      imageStyle={styles.heroStillImage}
                    >
                      <View style={styles.heroScrim}>
                        <Text style={styles.heroTitle}>{item.title}</Text>
                        <Text style={styles.heroSubtitle}>{item.subtitle}</Text>
                      </View>
                    </ImageBackground>

                    <View style={styles.showtimeTable}>
                      {item.showtimes.slice(0, 3).map((st) => (
                        <View
                          key={st.cinemaId + st.cinema}
                          style={styles.showtimeLine}
                        >
                          <Text style={styles.showtimeVenue} numberOfLines={1}>
                            {st.cinema}
                          </Text>
                          {st.times.length > 0 && (
                            <Text style={styles.showtimeMono}>
                              {st.times.slice(0, 3).join('  ')}
                            </Text>
                          )}
                        </View>
                      ))}
                    </View>
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        )}

        {/* Cinemas Tab */}
        {activeTab === 'cinemas' && (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 92 }}
          >
            <Text style={styles.sectionLabel}>
              {selectedCity.toUpperCase()} VENUES ({liveCinemas.length}) · TAP FOR PROGRAM
            </Text>
            {(liveCinemas.length > 0 ? liveCinemas : cityCinemas).map((c) => (
              <TouchableOpacity
                key={c.id}
                onPress={() => openCinemaSchedule(c)}
                style={styles.venueLookupRow}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.venueLookupName}>{c.name}</Text>
                  <Text style={styles.venueLookupSub}>
                    {c.suburb}
                    {c.distance ? ` · ${c.distance}` : ''}
                  </Text>
                </View>
                <Text style={styles.arrowText}>→</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* Events Tab */}
        {activeTab === 'events' && (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 92 }}
          >
            <Text style={styles.sectionLabel}>
              FEATURED SEASONS & RETROSPECTIVES
            </Text>
            {cityEvents.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>No events in {selectedCity}</Text>
                <Text style={styles.mutedText}>
                  Switch to Melbourne or Sydney via the Settings gear icon.
                </Text>
              </View>
            ) : (
              cityEvents.map((ev) => (
                <View key={ev.id} style={styles.eventEntry}>
                  <Image
                    source={{ uri: ev.poster }}
                    style={styles.eventImage}
                    resizeMode="cover"
                  />
                  <Text style={styles.eventTag}>{ev.tag}</Text>
                  <Text style={styles.eventTitle}>{ev.title}</Text>
                  <Text style={styles.eventVenue}>
                    {ev.venue} — {ev.dateLabel}
                  </Text>
                </View>
              ))
            )}
          </ScrollView>
        )}
      </View>

      {/* Movie Detail Modal */}
      <Modal
        visible={!!selectedMovie}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedMovie(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            {selectedMovie && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{selectedMovie.title}</Text>
                  <TouchableOpacity onPress={() => setSelectedMovie(null)}>
                    <Text style={styles.closeText}>CLOSE</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.modalMeta}>{selectedMovie.subtitle}</Text>

                <Text style={styles.modalOverview} numberOfLines={3}>
                  {selectedMovie.overview}
                </Text>

                <View style={styles.modalDateWrap}>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 16 }}
                  >
                    {DATES.filter((d) => d.id !== 'all').map((d) => {
                      const active = d.id === modalDate;
                      return (
                        <TouchableOpacity
                          key={d.id}
                          onPress={() => openMovieWithLiveTimes(selectedMovie, d.id)}
                          style={styles.modalDateItem}
                        >
                          <Text style={styles.dateDay}>{d.day}</Text>
                          <Text
                            style={[styles.dateNum, active && styles.dateNumActive]}
                          >
                            {d.date}
                          </Text>
                          {active && <View style={styles.dateUnderline} />}
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                <Text style={styles.sectionLabel}>
                  SHOWTIMES ({modalDate === 'all' ? 'TODAY' : modalDate})
                </Text>

                {modalNotice && (
                  <View style={[styles.noticeBanner, { marginHorizontal: 0 }]}>
                    <Text style={styles.noticeText}>API Notice: {modalNotice}</Text>
                  </View>
                )}

                {loadingTimes ? (
                  <View style={styles.modalLoading}>
                    <ActivityIndicator color={COLORS.ink} />
                    <Text style={styles.mutedText}>Fetching live times...</Text>
                  </View>
                ) : selectedMovie.showtimes.length === 0 ? (
                  <Text style={[styles.mutedText, { marginBottom: 18 }]}>
                    No sessions listed for this date.
                  </Text>
                ) : (
                  <ScrollView style={{ maxHeight: 240, marginBottom: 18 }}>
                    {selectedMovie.showtimes.map((st) => (
                      <View
                        key={st.cinemaId + st.cinema}
                        style={styles.modalShowtimeRow}
                      >
                        <Text style={styles.modalVenue}>
                          {st.cinema}{' '}
                          {st.format ? (
                            <Text style={styles.venueFormatTag}>
                              {st.format}
                            </Text>
                          ) : null}
                        </Text>

                        <View style={styles.pillRow}>
                          {st.times.length > 0 ? (
                            st.times.map((t) => (
                              <View key={t} style={styles.timePill}>
                                <Text style={styles.timePillText}>{t}</Text>
                              </View>
                            ))
                          ) : (
                            <Text style={styles.mutedText}>Check venue</Text>
                          )}
                        </View>
                      </View>
                    ))}
                  </ScrollView>
                )}

                <TouchableOpacity
                  style={[
                    styles.primaryBtn,
                    savedAlerts[selectedMovie.id] && styles.primaryBtnSaved,
                  ]}
                  onPress={() => toggleMovieAlert(selectedMovie.id)}
                >
                  <Text
                    style={[
                      styles.primaryBtnText,
                      savedAlerts[selectedMovie.id] && styles.primaryBtnTextSaved,
                    ]}
                  >
                    {savedAlerts[selectedMovie.id]
                      ? '✓ REMINDER SAVED'
                      : 'NOTIFY ME FOR NEW SESSIONS'}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Individual Cinema Schedule Modal */}
      <Modal
        visible={!!selectedCinema}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedCinema(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            {selectedCinema && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{selectedCinema.name}</Text>
                  <TouchableOpacity onPress={() => setSelectedCinema(null)}>
                    <Text style={styles.closeText}>CLOSE</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.modalMeta}>{selectedCinema.suburb}</Text>

                <View style={styles.modalDateWrap}>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 16 }}
                  >
                    {DATES.filter((d) => d.id !== 'all').map((d) => {
                      const active = d.id === cinemaDate;
                      return (
                        <TouchableOpacity
                          key={d.id}
                          onPress={() => openCinemaSchedule(selectedCinema, d.id)}
                          style={styles.modalDateItem}
                        >
                          <Text style={styles.dateDay}>{d.day}</Text>
                          <Text
                            style={[styles.dateNum, active && styles.dateNumActive]}
                          >
                            {d.date}
                          </Text>
                          {active && <View style={styles.dateUnderline} />}
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                <Text style={styles.sectionLabel}>PROGRAM · {cinemaDate}</Text>

                {loadingCinemaSchedule ? (
                  <View style={styles.modalLoading}>
                    <ActivityIndicator color={COLORS.ink} />
                    <Text style={styles.mutedText}>Loading cinema program...</Text>
                  </View>
                ) : cinemaSchedule.length === 0 ? (
                  <Text style={styles.mutedText}>
                    No sessions listed for this venue on {cinemaDate}.
                  </Text>
                ) : (
                  <ScrollView style={{ maxHeight: 340 }}>
                    {cinemaSchedule.map((f) => (
                      <View key={f.id} style={styles.cinemaProgramRow}>
                        <Image
                          source={{ uri: f.poster }}
                          style={styles.cinemaProgramThumb}
                          resizeMode="cover"
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.cinemaProgramTitle}>{f.title}</Text>
                          <View style={styles.pillRow}>
                            {f.times.map((t) => (
                              <View key={t} style={styles.timePill}>
                                <Text style={styles.timePillText}>{t}</Text>
                              </View>
                            ))}
                          </View>
                        </View>
                      </View>
                    ))}
                  </ScrollView>
                )}
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Settings Modal */}
      <Modal
        visible={settingsOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSettingsOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Settings</Text>
              <TouchableOpacity onPress={() => setSettingsOpen(false)}>
                <Text style={styles.closeText}>DONE</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionLabel}>CITY</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 10, marginBottom: 18 }}
            >
              {CITIES.map((city) => {
                const active = city === selectedCity;
                return (
                  <TouchableOpacity
                    key={city}
                    onPress={() => setSelectedCity(city)}
                    style={[
                      styles.cityOption,
                      active && styles.cityOptionActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.cityOptionText,
                        active && styles.cityOptionTextActive,
                      ]}
                    >
                      {city}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.sectionLabel}>
              HOME FEED VENUES ({followedCount}/{cityCinemas.length})
            </Text>
            <ScrollView style={{ maxHeight: 320 }}>
              <Text style={styles.groupHeading}>Indie & Repertory</Text>
              {indieCinemas.map(renderSettingsCinemaRow)}

              <Text style={[styles.groupHeading, { marginTop: 14 }]}>
                Major Chains
              </Text>
              {majorCinemas.map(renderSettingsCinemaRow)}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Bottom Bar */}
      <View style={styles.bottomBar}>
        {[
          { key: 'movies', label: 'FILMS' },
          { key: 'cinemas', label: 'CINEMAS' },
          { key: 'events', label: 'EVENTS' },
        ].map((tab) => {
          const active = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={styles.bottomTab}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text
                style={[styles.bottomLabel, active && styles.bottomLabelActive]}
              >
                {tab.label}
              </Text>
              {active && <View style={styles.bottomDot} />}
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.paper },
  header: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandWordmark: {
    fontFamily: DISPLAY_FONT,
    fontWeight: '800',
    fontSize: 30,
    color: COLORS.ink,
    letterSpacing: -0.6,
  },
  headerTagline: {
    fontSize: 12,
    color: COLORS.inkMuted,
    marginTop: 1,
  },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cityLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: COLORS.ink,
  },
  gearBtn: { padding: 2 },
  gearIcon: { fontSize: 18, color: COLORS.ink },
  hairline: { height: 1, backgroundColor: COLORS.rule, marginHorizontal: 18 },
  body: { flex: 1 },
  dateStripWrap: { paddingVertical: 10 },
  dateItem: { paddingHorizontal: 12, paddingVertical: 4, alignItems: 'center' },
  dateDivider: { borderRightWidth: 1, borderRightColor: COLORS.rule },
  dateDay: {
    fontSize: 9.5,
    letterSpacing: 1,
    color: COLORS.inkDim,
    marginBottom: 2,
    fontWeight: '600',
  },
  dateNum: { fontFamily: DISPLAY_FONT, fontSize: 16, color: COLORS.inkMuted },
  dateNumActive: { color: COLORS.ink, fontWeight: '800' },
  dateUnderline: {
    height: 2,
    width: 18,
    backgroundColor: COLORS.ink,
    marginTop: 3,
  },
  formatRowWrap: { paddingVertical: 10 },
  filterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.paper,
  },
  filterBtnActive: {
    backgroundColor: COLORS.ink,
    borderColor: COLORS.ink,
  },
  filterBtnText: {
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: 0.5,
    color: COLORS.inkMuted,
  },
  filterBtnTextActive: {
    color: COLORS.paper,
    fontWeight: '700',
  },
  searchInput: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    paddingVertical: 8,
    fontSize: 14,
    color: COLORS.ink,
  },
  noticeBanner: {
    marginHorizontal: 18,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: COLORS.paperSoft,
    borderLeftWidth: 2,
    borderLeftColor: COLORS.vermilion,
  },
  noticeText: {
    fontSize: 11.5,
    color: COLORS.vermilion,
    fontWeight: '600',
  },
  loadingWrap: { alignItems: 'center', paddingTop: 48, gap: 10 },
  filmEntry: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.ink,
  },
  heroStill: {
    width: '100%',
    height: 195,
    justifyContent: 'flex-end',
    backgroundColor: COLORS.paperSoft,
    marginBottom: 10,
  },
  heroStillImage: { resizeMode: 'cover' },
  heroScrim: {
    padding: 14,
    paddingTop: 28,
    backgroundColor: 'rgba(23, 21, 18, 0.56)',
  },
  heroTitle: {
    fontFamily: DISPLAY_FONT,
    fontWeight: '800',
    fontSize: 24,
    color: COLORS.white,
    letterSpacing: -0.3,
  },
  heroSubtitle: {
    fontSize: 12,
    color: 'rgba(244, 240, 232, 0.88)',
    marginTop: 2,
  },
  showtimeTable: { borderTopWidth: 1, borderTopColor: COLORS.rule },
  showtimeLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    gap: 8,
  },
  showtimeVenue: { fontSize: 12.5, color: COLORS.ink, flex: 1, fontWeight: '500' },
  showtimeMono: { fontFamily: MONO, fontSize: 11.5, color: COLORS.ink },
  sectionLabel: {
    fontSize: 10.5,
    letterSpacing: 1.4,
    color: COLORS.inkDim,
    fontWeight: '700',
    marginTop: 14,
    marginBottom: 10,
  },
  venueLookupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
  },
  venueLookupName: {
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    fontSize: 18,
    color: COLORS.ink,
  },
  venueLookupSub: { fontSize: 12, color: COLORS.inkMuted, marginTop: 2 },
  arrowText: { fontSize: 16, color: COLORS.ink },
  eventEntry: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
  },
  eventImage: { width: '100%', height: 160, marginBottom: 10 },
  eventTag: {
    fontFamily: MONO,
    fontSize: 10,
    color: COLORS.vermilion,
    marginBottom: 4,
  },
  eventTitle: {
    fontFamily: DISPLAY_FONT,
    fontWeight: '800',
    fontSize: 21,
    color: COLORS.ink,
  },
  eventVenue: { fontSize: 13, color: COLORS.inkMuted, marginTop: 3 },
  emptyBox: {
    margin: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.rule,
  },
  emptyTitle: {
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    fontSize: 18,
    color: COLORS.ink,
    marginBottom: 4,
  },
  mutedText: { fontSize: 13, color: COLORS.inkMuted, lineHeight: 18 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(23, 21, 18, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.paper,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 22,
    paddingBottom: 32,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 4,
  },
  modalTitle: {
    fontFamily: DISPLAY_FONT,
    fontWeight: '800',
    fontSize: 24,
    color: COLORS.ink,
    flex: 1,
  },
  closeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: COLORS.vermilion,
    marginTop: 6,
  },
  modalMeta: { fontSize: 12.5, color: COLORS.inkMuted, marginBottom: 10 },
  modalOverview: {
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.ink,
    marginBottom: 14,
  },
  modalDateWrap: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.rule,
    paddingVertical: 10,
    marginBottom: 6,
  },
  modalDateItem: { alignItems: 'center', minWidth: 36 },
  modalLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 16,
    marginBottom: 12,
  },
  modalShowtimeRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
  },
  modalVenue: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 8,
  },
  venueFormatTag: {
    fontFamily: MONO,
    fontSize: 10.5,
    color: COLORS.vermilion,
    fontWeight: '600',
  },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  timePill: {
    backgroundColor: COLORS.pillBg,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  timePillText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.ink,
  },
  cinemaProgramRow: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    alignItems: 'center',
  },
  cinemaProgramThumb: { width: 84, height: 56, backgroundColor: COLORS.paperSoft },
  cinemaProgramTitle: {
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    fontSize: 16,
    color: COLORS.ink,
    marginBottom: 6,
  },
  cityOption: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  cityOptionActive: { backgroundColor: COLORS.ink, borderColor: COLORS.ink },
  cityOptionText: { fontSize: 12, fontWeight: '600', color: COLORS.ink },
  cityOptionTextActive: { color: COLORS.paper },
  groupHeading: {
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    fontSize: 15,
    color: COLORS.ink,
    marginBottom: 6,
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
  },
  settingsCinemaName: { fontSize: 14, color: COLORS.ink, fontWeight: '600' },
  settingsCinemaSuburb: { fontSize: 12, color: COLORS.inkMuted },
  primaryBtn: {
    backgroundColor: COLORS.ink,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 4,
    marginTop: 4,
  },
  primaryBtnSaved: {
    backgroundColor: COLORS.paper,
    borderWidth: 1,
    borderColor: COLORS.ink,
  },
  primaryBtnText: {
    color: COLORS.paper,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  primaryBtnTextSaved: { color: COLORS.ink },
  bottomBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: COLORS.ink,
    backgroundColor: COLORS.paper,
    paddingVertical: 12,
    paddingBottom: Platform.OS === 'ios' ? 18 : 12,
  },
  bottomTab: { flex: 1, alignItems: 'center' },
  bottomLabel: {
    fontSize: 11,
    letterSpacing: 1.5,
    color: COLORS.inkMuted,
    fontWeight: '600',
  },
  bottomLabelActive: { color: COLORS.ink, fontWeight: '800' },
  bottomDot: {
    width: 14,
    height: 2,
    backgroundColor: COLORS.vermilion,
    marginTop: 4,
  },
});
