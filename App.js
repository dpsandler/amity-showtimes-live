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
  Linking,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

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

function buildUpcomingDates(days = 7) {
  const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const list = [];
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
    { id: 'mel-astor', name: 'Astor Theatre', suburb: 'St Kilda', type: 'Indie', website: 'https://www.astortheatre.net.au' },
    { id: 'mel-acmi', name: 'ACMI', suburb: 'Federation Square', type: 'Indie', website: 'https://www.acmi.net.au/whats-on/' },
    { id: 'mel-nova', name: 'Cinema Nova', suburb: 'Carlton', type: 'Indie', website: 'https://www.cinemanova.com.au' },
    { id: 'mel-sun', name: 'Sun Theatre', suburb: 'Yarraville', type: 'Indie', website: 'https://www.suntheatre.com.au' },
    { id: 'mel-lido', name: 'Lido Cinemas', suburb: 'Hawthorn', type: 'Indie', website: 'https://www.lidocinemas.com.au' },
    { id: 'mel-hoyts-mc', name: 'HOYTS Melbourne Central', suburb: 'CBD', type: 'Major', website: 'https://www.hoyts.com.au' },
    { id: 'mel-village-jam', name: 'Village Jam Factory', suburb: 'South Yarra', type: 'Major', website: 'https://villagecinemas.com.au' },
  ],
  Sydney: [
    { id: 'syd-ritz', name: 'Ritz Cinemas', suburb: 'Randwick', type: 'Indie', website: 'https://www.ritzcinemas.com.au' },
    { id: 'syd-golden-age', name: 'Golden Age Cinema', suburb: 'Surry Hills', type: 'Indie', website: 'https://www.ourgoldenage.com.au' },
    { id: 'syd-dendy-newtown', name: 'Dendy Cinemas', suburb: 'Newtown', type: 'Indie', website: 'https://www.dendy.com.au' },
    { id: 'syd-palace-central', name: 'Palace Central', suburb: 'Chippendale', type: 'Indie', website: 'https://www.palacecinemas.com.au' },
    { id: 'syd-event-gs', name: 'Event Cinemas George St', suburb: 'CBD', type: 'Major', website: 'https://www.eventcinemas.com.au' },
  ],
  Brisbane: [
    { id: 'bne-palace-james', name: 'Palace James Street', suburb: 'Fortitude Valley', type: 'Indie', website: 'https://www.palacecinemas.com.au' },
    { id: 'bne-dendy-coorparoo', name: 'Dendy Coorparoo', suburb: 'Coorparoo', type: 'Indie', website: 'https://www.dendy.com.au' },
    { id: 'bne-event-myer', name: 'Event Cinemas Myer Centre', suburb: 'CBD', type: 'Major', website: 'https://www.eventcinemas.com.au' },
  ],
  Perth: [
    { id: 'per-luna', name: 'Luna Palace Cinemas', suburb: 'Leederville', type: 'Indie', website: 'https://www.lunapalace.com.au' },
    { id: 'per-windsor', name: 'Windsor Cinema', suburb: 'Nedlands', type: 'Indie', website: 'https://www.lunapalace.com.au' },
    { id: 'per-event-innaloo', name: 'Event Cinemas Innaloo', suburb: 'Innaloo', type: 'Major', website: 'https://www.eventcinemas.com.au' },
  ],
  Adelaide: [
    { id: 'adl-palace-nova', name: 'Palace Nova Eastend', suburb: 'CBD', type: 'Indie', website: 'https://www.palacenova.com.au' },
    { id: 'adl-piccadilly', name: 'Piccadilly Cinema', suburb: 'North Adelaide', type: 'Indie', website: 'https://www.wallis.com.au' },
    { id: 'adl-event-marion', name: 'Event Cinemas Marion', suburb: 'Oaklands Park', type: 'Major', website: 'https://www.eventcinemas.com.au' },
  ],
};

const VENUE_URL_BY_ID = Object.values(CINEMAS_BY_CITY)
  .flat()
  .reduce((acc, c) => {
    acc[c.id] = c.website;
    acc[c.name.toLowerCase()] = c.website;
    return acc;
  }, {});

function resolveCinemaUrl(venueName, cinemaId, explicitUrl) {
  if (explicitUrl) return explicitUrl;
  if (cinemaId && VENUE_URL_BY_ID[cinemaId]) return VENUE_URL_BY_ID[cinemaId];
  const key = (venueName || '').toLowerCase();
  if (VENUE_URL_BY_ID[key]) return VENUE_URL_BY_ID[key];
  return `https://www.google.com/search?q=${encodeURIComponent(`${venueName || 'cinema'} tickets showtimes`)}`;
}

async function openExternalUrl(url) {
  try {
    const supported = await Linking.canOpenURL(url);
    if (!supported) {
      Alert.alert('Unable to open link', 'This URL cannot be opened on your device.');
      return;
    }
    await Linking.openURL(url);
  } catch {
    Alert.alert('Unable to open link', 'Please try again.');
  }
}

const SAMPLE_TIMES_BY_DAY_OFFSET = [
  ['4:15', '7:30', '9:45'],
  ['5:00', '8:15'],
  ['6:30', '9:00'],
  ['3:45', '6:15', '8:45'],
  ['5:30', '8:00'],
  ['4:00', '7:15', '9:30'],
  ['6:00', '8:45'],
];

function getDayOffset(dateId) {
  const idx = DATES.findIndex((d) => d.id === dateId);
  return idx >= 0 ? idx : 0;
}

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
      { cinemaId: 'mel-hoyts-mc', cinema: 'HOYTS Melbourne Central', label: 'CBD', format: 'IMAX', times: ['4:15', '7:30', '9:45'], website: 'https://www.hoyts.com.au' },
      { cinemaId: 'mel-village-jam', cinema: 'Village Jam Factory', label: 'South Yarra', format: 'STANDARD', times: ['5:00', '8:15'], website: 'https://villagecinemas.com.au' },
      { cinemaId: 'mel-nova', cinema: 'Cinema Nova', label: 'Carlton', format: '35MM', times: ['6:30', '9:00'], website: 'https://www.cinemanova.com.au' },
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
    dateIds: DATES.slice(0, 5).map((d) => d.id),
    poster: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=1200&q=80',
    showtimes: [
      { cinemaId: 'mel-astor', cinema: 'Astor Theatre', label: 'St Kilda', format: '35MM', times: ['7:30', '9:15'], website: 'https://www.astortheatre.net.au' },
      { cinemaId: 'mel-acmi', cinema: 'ACMI', label: 'Fed Square', format: '4K', times: ['6:00'], website: 'https://www.acmi.net.au/whats-on/' },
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
    dateIds: DATES.slice(1).map((d) => d.id),
    poster: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=1200&q=80',
    showtimes: [
      { cinemaId: 'mel-acmi', cinema: 'ACMI', label: 'Fed Square', format: 'Q&A', times: ['6:00'], website: 'https://www.acmi.net.au/whats-on/' },
      { cinemaId: 'mel-nova', cinema: 'Cinema Nova', label: 'Carlton', format: 'STANDARD', times: ['8:30'], website: 'https://www.cinemanova.com.au' },
    ],
  },
];

function getShowtimesForDate(movie, dateId) {
  const base = movie.showtimes || [];
  if (movie.showtimesByDate && movie.showtimesByDate[dateId]) {
    return movie.showtimesByDate[dateId];
  }
  const offset = getDayOffset(dateId);
  if (offset === 0) return base;
  return base.map((st, i) => ({
    ...st,
    times:
      st.times && st.times.length > 0
        ? SAMPLE_TIMES_BY_DAY_OFFSET[(offset + i) % SAMPLE_TIMES_BY_DAY_OFFSET.length].slice(
            0,
            st.times.length
          )
        : [],
  }));
}

const SAMPLE_EVENTS = [
  {
    id: 'e1',
    title: '35mm Summer Noir Season',
    venue: 'Astor Theatre, St Kilda',
    city: 'Melbourne',
    dateLabel: 'Running Now',
    tag: 'SEASON',
    poster: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=1200&q=80',
    website: 'https://www.astortheatre.net.au',
  },
  {
    id: 'e2',
    title: 'Wong Kar-wai Retrospective',
    venue: 'ACMI, Federation Square',
    city: 'Melbourne',
    dateLabel: 'Starts Boxing Day',
    tag: 'RETROSPECTIVE',
    poster: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=1200&q=80',
    website: 'https://www.acmi.net.au/whats-on/',
  },
  {
    id: 'e3',
    title: 'Midnight 35mm Double Feature',
    venue: 'Ritz Cinemas, Randwick',
    city: 'Sydney',
    dateLabel: 'Fri · 9:30 PM',
    tag: 'SPECIAL EVENT',
    poster: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=1200&q=80',
    website: 'https://www.ritzcinemas.com.au',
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

  const queryDate = dateId || DATES[0].id;
  const url = `https://api-gate2.movieglu.com/filmShowTimes/?film_id=${filmId}&date=${queryDate}`;
  const res = await fetch(url, { headers: getMovieGluHeaders(city) });

  if (!res.ok) {
    return { error: `MovieGlu HTTP ${res.status}`, cinemas: [] };
  }

  const data = await res.json();
  const parsed = (data.cinemas || []).slice(0, 10).map((c) => {
    const { format, times } = parseMovieGluShowings(c.showings);
    const cid = String(c.cinema_id);
    return {
      cinemaId: cid,
      cinema: c.cinema_name,
      label: typeof c.distance === 'number' ? `${c.distance.toFixed(1)} km` : city,
      format,
      times: times.length > 0 ? times : [],
      website: resolveCinemaUrl(c.cinema_name, cid),
    };
  });

  return { error: null, cinemas: parsed };
}

async function fetchShowtimesFromMovieGlu(city, dateId) {
  if (!MOVIEGLU_CONFIG.apiKey || !MOVIEGLU_CONFIG.client) {
    return { error: null, movies: null };
  }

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

  const enriched = await Promise.all(
    films.map(async (f, idx) => {
      const filmId = String(f.film_id);
      const hdImage = await fetchTMDBBackdropByTitle(f.film_name);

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
  const res = await fetch('https://api-gate2.movieglu.com/cinemasNearby/?n=40', {
    headers: getMovieGluHeaders(city),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return (data.cinemas || []).map((c) => {
    const cid = String(c.cinema_id);
    return {
      id: cid,
      name: c.cinema_name,
      suburb: c.address || city,
      distance: typeof c.distance === 'number' ? `${c.distance.toFixed(1)} km` : '',
      website: resolveCinemaUrl(c.cinema_name, cid),
    };
  });
}

async function fetchCinemaSchedule(cinemaId, dateId, city) {
  if (!MOVIEGLU_CONFIG.apiKey || !MOVIEGLU_CONFIG.client) return [];
  const queryDate = dateId || DATES[0].id;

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
  const [selectedDate, setSelectedDate] = useState(DATES[0].id);
  const [modalDate, setModalDate] = useState(DATES[0].id);
  const [selectedFormat, setSelectedFormat] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedMovie, setSelectedMovie] = useState(null);
  const [savedAlerts, setSavedAlerts] = useState({ f2: true });
  const [purchasedTickets, setPurchasedTickets] = useState({
    f1: {
      cinema: 'HOYTS Melbourne Central',
      dateLabel: 'Tonight · 7:30 PM',
    },
  });

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cityPickerOpen, setCityPickerOpen] = useState(false);

  const [movies, setMovies] = useState(FALLBACK_MOVIES);
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [loadingTimes, setLoadingTimes] = useState(false);
  const [feedNotice, setFeedNotice] = useState(null);
  const [modalNotice, setModalNotice] = useState(null);
  const [usingLiveTMDB, setUsingLiveTMDB] = useState(false);

  const [liveCinemas, setLiveCinemas] = useState([]);
  const [selectedCinema, setSelectedCinema] = useState(null);
  const [cinemaSchedule, setCinemaSchedule] = useState([]);
  const [cinemaDate, setCinemaDate] = useState(DATES[0].id);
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
        const jsonMovies = await fetchShowtimesFromJSON(selectedCity);
        if (!cancelled && jsonMovies && jsonMovies.length > 0) {
          setMovies(jsonMovies);
          setUsingLiveTMDB(false);
          return;
        }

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
                  times: SAMPLE_TIMES_BY_DAY_OFFSET[idx % SAMPLE_TIMES_BY_DAY_OFFSET.length],
                  website: firstVenue.website,
                },
                {
                  cinemaId: secondVenue.id,
                  cinema: secondVenue.name,
                  label: secondVenue.suburb,
                  format: 'STANDARD',
                  times: SAMPLE_TIMES_BY_DAY_OFFSET[(idx + 1) % SAMPLE_TIMES_BY_DAY_OFFSET.length],
                  website: secondVenue.website,
                },
              ],
            };
          });
          setMovies(mapped);
          setUsingLiveTMDB(true);
        }
      } catch {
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
    setSelectedCinema({
      ...cinema,
      website: resolveCinemaUrl(cinema.name, cinema.id, cinema.website),
    });
    setCinemaDate(targetDate);

    if (!MOVIEGLU_CONFIG.apiKey || !MOVIEGLU_CONFIG.client) {
      const offset = getDayOffset(targetDate);
      setCinemaSchedule(
        FALLBACK_MOVIES.map((m, idx) => ({
          id: m.id,
          title: m.title,
          poster: m.poster,
          times: SAMPLE_TIMES_BY_DAY_OFFSET[(offset + idx) % SAMPLE_TIMES_BY_DAY_OFFSET.length],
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
    setSelectedMovie({
      ...movie,
      activeShowtimes: getShowtimesForDate(movie, targetDate),
    });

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
              activeShowtimes: result.cinemas.length > 0 ? result.cinemas : [],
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

  const toggleTicketPurchased = (movie) => {
    setPurchasedTickets((prev) => {
      if (prev[movie.id]) {
        const next = { ...prev };
        delete next[movie.id];
        return next;
      }
      const firstShow = (movie.activeShowtimes || movie.showtimes)?.[0];
      return {
        ...prev,
        [movie.id]: {
          cinema: firstShow?.cinema || `${selectedCity} Screening`,
          dateLabel: `${modalDate} · ${firstShow?.times?.[0] || 'TBA'}`,
        },
      };
    });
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
    const matchesDate = !m.dateIds || m.dateIds.includes(selectedDate);
    const matchesSearch =
      !searchQuery.trim() ||
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.showtimes.some((s) =>
        s.cinema.toLowerCase().includes(searchQuery.toLowerCase())
      );
    return matchesFormat && matchesDate && matchesSearch;
  });

  const cityEvents = SAMPLE_EVENTS.filter((e) => e.city === selectedCity);
  const upcomingScreenings = movies.filter((m) => purchasedTickets[m.id]);
  const wantToSeeMovies = movies.filter((m) => savedAlerts[m.id]);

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

  const NAV_ITEMS = [
    { key: 'movies', label: 'Films', icon: 'ticket-outline', iconActive: 'ticket' },
    { key: 'cinemas', label: 'Cinemas', icon: 'business-outline', iconActive: 'business' },
    { key: 'events', label: 'Events', icon: 'calendar-outline', iconActive: 'calendar' },
    { key: 'profile', label: 'Profile', icon: 'person-outline', iconActive: 'person' },
  ];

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
            {activeTab === 'profile' && 'Your Profile & Saved Screenings'}
          </Text>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={() => setCityPickerOpen(true)}
            style={styles.cityDropdownBtn}
            activeOpacity={0.7}
          >
            <Text style={styles.cityLabel}>{selectedCity.toUpperCase()}</Text>
            <Ionicons name="chevron-down" size={13} color={COLORS.ink} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setSettingsOpen(true)}
            style={styles.gearBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="settings-outline" size={19} color={COLORS.ink} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.hairline} />

      {/* Body */}
      <View style={styles.body}>
        {/* Films Tab */}
        {activeTab === 'movies' && (
          <View style={{ flex: 1 }}>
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
                  Try clearing your search or picking another day.
                </Text>
              </View>
            ) : (
              <FlatList
                data={filteredMovies}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                  paddingHorizontal: 18,
                  paddingBottom: 112,
                }}
                renderItem={({ item }) => {
                  const dayTimes = getShowtimesForDate(item, selectedDate);
                  return (
                    <TouchableOpacity
                      activeOpacity={0.9}
                      onPress={() => openMovieWithLiveTimes(item, selectedDate)}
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
                        {dayTimes.slice(0, 3).map((st) => (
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
                  );
                }}
              />
            )}
          </View>
        )}

        {/* Cinemas Tab */}
        {activeTab === 'cinemas' && (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 112 }}
          >
            <Text style={styles.sectionLabel}>
              {selectedCity.toUpperCase()} VENUES · TAP FOR PROGRAM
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
            contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 112 }}
          >
            <Text style={styles.sectionLabel}>
              FEATURED SEASONS & RETROSPECTIVES
            </Text>
            {cityEvents.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>No events in {selectedCity}</Text>
                <Text style={styles.mutedText}>
                  Switch to Melbourne or Sydney via the city picker above.
                </Text>
              </View>
            ) : (
              cityEvents.map((ev) => (
                <TouchableOpacity
                  key={ev.id}
                  activeOpacity={0.88}
                  onPress={() => openExternalUrl(resolveCinemaUrl(ev.venue, null, ev.website))}
                  style={styles.eventEntry}
                >
                  <Image
                    source={{ uri: ev.poster }}
                    style={styles.eventImage}
                    resizeMode="cover"
                  />
                  <Text style={styles.eventTag}>{ev.tag}</Text>
                  <Text style={styles.eventTitle}>{ev.title}</Text>
                  <Text style={styles.eventVenue}>
                    {ev.venue} — {ev.dateLabel} · Website ↗
                  </Text>
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        )}

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 112 }}
          >
            <Text style={styles.sectionLabel}>CITY</Text>
            <TouchableOpacity
              style={styles.profileCityRow}
              onPress={() => setCityPickerOpen(true)}
              activeOpacity={0.7}
            >
              <Text style={styles.profileCityValue}>{selectedCity}</Text>
              <Ionicons name="chevron-down" size={16} color={COLORS.ink} />
            </TouchableOpacity>

            <Text style={[styles.sectionLabel, { marginTop: 26 }]}>
              UPCOMING SCREENINGS
            </Text>
            {upcomingScreenings.length === 0 ? (
              <View style={styles.emptyInlineBox}>
                <Text style={styles.mutedText}>
                  No upcoming tickets yet. Open any film and tap “Mark Ticket Purchased.”
                </Text>
              </View>
            ) : (
              upcomingScreenings.map((m) => {
                const ticket = purchasedTickets[m.id];
                return (
                  <TouchableOpacity
                    key={m.id}
                    onPress={() => openMovieWithLiveTimes(m, selectedDate)}
                    style={styles.profileFilmRow}
                    activeOpacity={0.8}
                  >
                    <Image
                      source={{ uri: m.poster }}
                      style={styles.profileThumb}
                      resizeMode="cover"
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.profileFilmTitle}>{m.title}</Text>
                      <Text style={styles.profileFilmMeta}>
                        {ticket.cinema} · {ticket.dateLabel}
                      </Text>
                      <View style={styles.ticketConfirmedRow}>
                        <Ionicons name="ticket" size={12} color={COLORS.vermilion} />
                        <Text style={styles.ticketConfirmedText}>TICKET CONFIRMED</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}

            <Text style={[styles.sectionLabel, { marginTop: 26 }]}>
              WANT TO SEE
            </Text>
            {wantToSeeMovies.length === 0 ? (
              <View style={styles.emptyInlineBox}>
                <Text style={styles.mutedText}>
                  Your watchlist is empty. Tap “Notify Me” on any film to track it here.
                </Text>
              </View>
            ) : (
              wantToSeeMovies.map((m) => (
                <View key={m.id} style={styles.profileFilmRow}>
                  <TouchableOpacity
                    onPress={() => openMovieWithLiveTimes(m, selectedDate)}
                    style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 }}
                    activeOpacity={0.8}
                  >
                    <Image
                      source={{ uri: m.poster }}
                      style={styles.profileThumb}
                      resizeMode="cover"
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.profileFilmTitle}>{m.title}</Text>
                      <Text style={styles.profileFilmMeta}>{m.subtitle}</Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => toggleMovieAlert(m.id)}
                    style={styles.alertPillActive}
                  >
                    <Ionicons name="notifications" size={12} color={COLORS.paper} />
                    <Text style={styles.alertPillActiveText}>Alert Active</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </ScrollView>
        )}
      </View>

      {/* Quick City Picker Modal */}
      <Modal
        visible={cityPickerOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setCityPickerOpen(false)}
      >
        <TouchableOpacity
          style={styles.centerModalOverlay}
          activeOpacity={1}
          onPress={() => setCityPickerOpen(false)}
        >
          <View style={styles.cityPickerCard}>
            <Text style={[styles.sectionLabel, { marginTop: 0 }]}>SELECT CITY</Text>
            {CITIES.map((city) => {
              const active = city === selectedCity;
              return (
                <TouchableOpacity
                  key={city}
                  onPress={() => {
                    setSelectedCity(city);
                    setCityPickerOpen(false);
                  }}
                  style={styles.cityPickerRow}
                >
                  <Text
                    style={[
                      styles.cityPickerText,
                      active && { fontWeight: '800', color: COLORS.vermilion },
                    ]}
                  >
                    {city}
                  </Text>
                  {active && (
                    <Ionicons name="checkmark" size={18} color={COLORS.vermilion} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>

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
                    {DATES.map((d) => {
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

                <Text style={styles.sectionLabel}>SHOWTIMES ({modalDate})</Text>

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
                ) : (selectedMovie.activeShowtimes || []).length === 0 ? (
                  <Text style={[styles.mutedText, { marginBottom: 18 }]}>
                    No sessions listed for this date.
                  </Text>
                ) : (
                  <ScrollView style={{ maxHeight: 220, marginBottom: 16 }}>
                    {(selectedMovie.activeShowtimes || []).map((st) => {
                      const venueUrl = resolveCinemaUrl(
                        st.cinema,
                        st.cinemaId,
                        st.website
                      );
                      return (
                        <View
                          key={st.cinemaId + st.cinema}
                          style={styles.modalShowtimeRow}
                        >
                          <View style={styles.modalVenueHeader}>
                            <Text style={styles.modalVenue}>
                              {st.cinema}{' '}
                              {st.format ? (
                                <Text style={styles.venueFormatTag}>
                                  {st.format}
                                </Text>
                              ) : null}
                            </Text>
                            <TouchableOpacity
                              onPress={() => openExternalUrl(venueUrl)}
                              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                            >
                              <Text style={styles.venueLinkText}>Website ↗</Text>
                            </TouchableOpacity>
                          </View>

                          <View style={styles.pillRow}>
                            {st.times.length > 0 ? (
                              st.times.map((t) => (
                                <TouchableOpacity
                                  key={t}
                                  style={styles.timePill}
                                  onPress={() => openExternalUrl(venueUrl)}
                                >
                                  <Text style={styles.timePillText}>{t}</Text>
                                </TouchableOpacity>
                              ))
                            ) : (
                              <TouchableOpacity onPress={() => openExternalUrl(venueUrl)}>
                                <Text style={styles.venueLinkText}>Check venue ↗</Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>
                      );
                    })}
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
                      ? '✓ IN WANT TO SEE (ALERT ON)'
                      : 'NOTIFY ME / WANT TO SEE'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.secondaryBtn,
                    purchasedTickets[selectedMovie.id] && styles.secondaryBtnActive,
                  ]}
                  onPress={() => toggleTicketPurchased(selectedMovie)}
                >
                  <Text
                    style={[
                      styles.secondaryBtnText,
                      purchasedTickets[selectedMovie.id] && { color: COLORS.vermilion },
                    ]}
                  >
                    {purchasedTickets[selectedMovie.id]
                      ? '✓ TICKET PURCHASED (REMOVE)'
                      : 'MARK TICKET PURCHASED'}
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

                <View style={styles.cinemaModalMetaRow}>
                  <Text style={styles.modalMeta}>{selectedCinema.suburb}</Text>
                  <TouchableOpacity
                    onPress={() =>
                      openExternalUrl(
                        resolveCinemaUrl(
                          selectedCinema.name,
                          selectedCinema.id,
                          selectedCinema.website
                        )
                      )
                    }
                  >
                    <Text style={styles.venueLinkText}>Open Cinema Site ↗</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.modalDateWrap}>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 16 }}
                  >
                    {DATES.map((d) => {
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
                              <TouchableOpacity
                                key={t}
                                style={styles.timePill}
                                onPress={() =>
                                  openExternalUrl(
                                    resolveCinemaUrl(
                                      selectedCinema.name,
                                      selectedCinema.id,
                                      selectedCinema.website
                                    )
                                  )
                                }
                              >
                                <Text style={styles.timePillText}>{t}</Text>
                              </TouchableOpacity>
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

      {/* Floating Pill-Shaped Bottom Navigation Menu */}
      <View style={styles.floatingBarWrap} pointerEvents="box-none">
        <View style={styles.floatingPill}>
          {NAV_ITEMS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={styles.pillTab}
                onPress={() => setActiveTab(tab.key)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={active ? tab.iconActive : tab.icon}
                  size={20}
                  color={active ? COLORS.ink : COLORS.inkMuted}
                />
                <Text
                  style={[styles.pillLabel, active && styles.pillLabelActive]}
                >
                  {tab.label}
                </Text>
                {active && <View style={styles.pillDot} />}
              </TouchableOpacity>
            );
          })}
        </View>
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
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cityDropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  cityLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: COLORS.ink,
  },
  gearBtn: { padding: 2 },
  hairline: { height: 1, backgroundColor: COLORS.rule, marginHorizontal: 18 },
  body: { flex: 1 },
  dateStripWrap: { paddingVertical: 10 },
  dateItem: { paddingHorizontal: 14, paddingVertical: 4, alignItems: 'center' },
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
  emptyInlineBox: {
    paddingVertical: 14,
    borderTopWidth: 1,
    borderBottomWidth: 1,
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
  profileCityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.rule,
  },
  profileCityValue: {
    fontFamily: DISPLAY_FONT,
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.ink,
  },
  profileFilmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
  },
  profileThumb: {
    width: 84,
    height: 54,
    backgroundColor: COLORS.paperSoft,
  },
  profileFilmTitle: {
    fontFamily: DISPLAY_FONT,
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.ink,
  },
  profileFilmMeta: {
    fontSize: 12,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  ticketConfirmedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 5,
  },
  ticketConfirmedText: {
    fontFamily: MONO,
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.vermilion,
    letterSpacing: 0.6,
  },
  alertPillActive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.vermilion,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  alertPillActiveText: {
    color: COLORS.paper,
    fontSize: 11,
    fontWeight: '700',
  },
  centerModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(23, 21, 18, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  cityPickerCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: COLORS.paper,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.rule,
    padding: 20,
  },
  cityPickerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
  },
  cityPickerText: {
    fontFamily: DISPLAY_FONT,
    fontSize: 18,
    color: COLORS.ink,
  },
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
  cinemaModalMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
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
  modalVenueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  modalVenue: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.ink,
    flex: 1,
  },
  venueLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.vermilion,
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
  secondaryBtn: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 4,
    marginTop: 8,
  },
  secondaryBtnActive: {
    borderColor: COLORS.vermilion,
  },
  secondaryBtnText: {
    color: COLORS.ink,
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  floatingBarWrap: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: Platform.OS === 'ios' ? 24 : 16,
    alignItems: 'center',
  },
  floatingPill: {
    flexDirection: 'row',
    width: '100%',
    backgroundColor: COLORS.paperSoft,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.rule,
    paddingVertical: 9,
    paddingHorizontal: 10,
    shadowColor: COLORS.ink,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  pillTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  pillLabel: {
    fontSize: 10.5,
    color: COLORS.inkMuted,
    marginTop: 2,
    fontWeight: '600',
  },
  pillLabelActive: {
    color: COLORS.ink,
    fontWeight: '800',
  },
  pillDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.vermilion,
    marginTop: 2,
  },
});
