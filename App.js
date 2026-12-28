import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  FlatList,
  ScrollView,
  TouchableOpacity,
  Image,
  ImageBackground,
  Modal,
  Linking,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
  TextInput,
  Platform,
  Animated,
  PanResponder,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { curateHomepageMovies } from './curation';

const SHOWTIMES_URL =
  'https://raw.githubusercontent.com/dpsandler/amity-showtimes-live/refs/heads/main/showtimes.json';

const TMDB_API_KEY = process.env.EXPO_PUBLIC_TMDB_API_KEY || '';
const TMDB_IMG_BASE = 'https://image.tmdb.org/t/p/w780';

const CITIES = ['Melbourne', 'Sydney', 'Brisbane', 'Perth', 'Adelaide'];
const FORMAT_FILTERS = ['35mm', '70mm', 'IMAX', 'Q&A'];
const CURATION_FILTERS = [
  { key: 'new', label: 'New' },
  { key: 'repertory', label: 'Repertory' },
];

// All 23 Greater Melbourne Cinemas
const VENUE_URLS = {
  'mel-acmi': 'https://www.acmi.net.au/whats-on/',
  'mel-hoyts-mc': 'https://www.hoyts.com.au/cinemas/melbourne-central',
  'mel-kino': 'https://www.palacecinemas.com.au/cinemas/kino',
  'mel-nova': 'https://www.cinemanova.com.au/',
  'mel-astor': 'https://www.astortheatre.net.au/',
  'mel-imax': 'https://imaxmelbourne.com.au/',
  'mel-classic': 'https://www.classiccinemas.com.au/',
  'mel-como': 'https://www.palacecinemas.com.au/cinemas/palace-cinema-como',
  'mel-village-jam': 'https://villagecinemas.com.au/cinemas/jam-factory',
  'mel-lido': 'https://www.lidocinemas.com.au/',
  'mel-rivoli': 'https://villagecinemas.com.au/cinemas/rivoli',
  'mel-balwyn': 'https://www.palacecinemas.com.au/cinemas/palace-balwyn',
  'mel-brighton': 'https://www.palacecinemas.com.au/cinemas/palace-brighton-bay',
  'mel-dendy-brighton': 'https://www.dendy.com.au/cinemas/brighton',
  'mel-cameo': 'https://www.cameocinemas.com.au/',
  'mel-sun': 'https://www.suntheatre.com.au/',
  'mel-westgarth': 'https://www.palacecinemas.com.au/cinemas/palace-westgarth',
  'mel-pentridge': 'https://www.palacecinemas.com.au/cinemas/palace-pentridge',
  'mel-hoyts-highpoint': 'https://www.hoyts.com.au/cinemas/highpoint',
  'mel-hoyts-chadstone': 'https://www.hoyts.com.au/cinemas/chadstone',
  'mel-village-southland': 'https://villagecinemas.com.au/cinemas/southland',
  'mel-village-doncaster': 'https://villagecinemas.com.au/cinemas/doncaster',
  'mel-hoyts-ringwood': 'https://www.hoyts.com.au/cinemas/eastland',
};

const VENUE_NAMES = {
  'mel-acmi': 'ACMI',
  'mel-hoyts-mc': 'HOYTS Melbourne Central',
  'mel-kino': 'Palace Kino',
  'mel-nova': 'Cinema Nova',
  'mel-astor': 'The Astor Theatre',
  'mel-imax': 'IMAX Melbourne',
  'mel-classic': 'Classic Cinemas',
  'mel-como': 'Palace Cinema Como',
  'mel-village-jam': 'Village Jam Factory',
  'mel-lido': 'Lido Cinemas',
  'mel-rivoli': 'Rivoli Cinemas',
  'mel-balwyn': 'Palace Balwyn',
  'mel-brighton': 'Palace Brighton Bay',
  'mel-dendy-brighton': 'Dendy Brighton',
  'mel-cameo': 'Cameo Cinemas',
  'mel-sun': 'Sun Theatre',
  'mel-westgarth': 'Palace Westgarth',
  'mel-pentridge': 'Palace Pentridge',
  'mel-hoyts-highpoint': 'HOYTS Highpoint',
  'mel-hoyts-chadstone': 'HOYTS Chadstone',
  'mel-village-southland': 'Village Southland',
  'mel-village-doncaster': 'Village Doncaster',
  'mel-hoyts-ringwood': 'HOYTS Eastland',
};

const VENUE_SUBURBS = {
  'mel-acmi': 'Federation Square',
  'mel-hoyts-mc': 'CBD',
  'mel-kino': 'CBD',
  'mel-nova': 'Carlton',
  'mel-astor': 'St Kilda',
  'mel-imax': 'Carlton',
  'mel-classic': 'Elsternwick',
  'mel-como': 'South Yarra',
  'mel-village-jam': 'South Yarra',
  'mel-lido': 'Hawthorn',
  'mel-rivoli': 'Camberwell',
  'mel-balwyn': 'Balwyn',
  'mel-brighton': 'Brighton',
  'mel-dendy-brighton': 'Brighton',
  'mel-cameo': 'Belgrave',
  'mel-sun': 'Yarraville',
  'mel-westgarth': 'Northcote',
  'mel-pentridge': 'Coburg',
  'mel-hoyts-highpoint': 'Maribyrnong',
  'mel-hoyts-chadstone': 'Chadstone',
  'mel-village-southland': 'Cheltenham',
  'mel-village-doncaster': 'Doncaster',
  'mel-hoyts-ringwood': 'Ringwood',
};

const SEAT_SIGNAL_META = {
  seats_open: { label: 'Seats open', bg: '#E4DDD0', color: '#171512' },
  filling_fast: { label: 'Filling fast', bg: '#F6E2DC', color: '#8B3420' },
  nearly_full: { label: 'Nearly full', bg: '#F2D2C9', color: '#8B3420' },
  sold_out: { label: 'Sold out', bg: '#171512', color: '#F4F0E8' },
};

const SAMPLE_EVENTS = [
  {
    id: 'e1',
    title: '35mm Summer Noir Season',
    venue: 'The Astor Theatre, St Kilda',
    city: 'Melbourne',
    dateLabel: 'Running Now',
    tag: 'SEASON',
    url: 'https://www.astortheatre.net.au/',
    poster:
      'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=1000&q=80',
  },
  {
    id: 'e2',
    title: 'Wong Kar-wai Retrospective',
    venue: 'ACMI, Federation Square',
    city: 'Melbourne',
    dateLabel: 'Starts Boxing Day',
    tag: 'RETROSPECTIVE',
    url: 'https://www.acmi.net.au/whats-on/',
    poster:
      'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=1000&q=80',
  },
  {
    id: 'e3',
    title: 'Midnight 35mm Double Feature',
    venue: 'Cinema Nova, Carlton',
    city: 'Melbourne',
    dateLabel: 'Fri 9:30 PM',
    tag: 'SPECIAL EVENT',
    url: 'https://www.cinemanova.com.au/',
    poster:
      'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=1000&q=80',
  },
];

const FALLBACK_STILL =
  'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=900&q=80';

const DISPLAY_FONT = Platform.select({
  ios: 'AvenirNext-Heavy',
  android: 'sans-serif-black',
  default: 'System',
});

const BODY_FONT = Platform.select({
  ios: 'AvenirNext-DemiBold',
  android: 'sans-serif-medium',
  default: 'System',
});

// ---------------------------------------------------------------------------
// Exported helper functions & safe components
// ---------------------------------------------------------------------------
export function buildUpcomingDates(days = 7) {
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
      date: dd,
    });
  }
  return list;
}

export function resolveBookingUrl(stOrUrl) {
  const raw =
    typeof stOrUrl === 'string'
      ? stOrUrl
      : stOrUrl?.url ||
        VENUE_URLS[stOrUrl?.cinemaId] ||
        VENUE_URLS[stOrUrl?.cinema] ||
        '';
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function timeToMinutes(t) {
  const s = String(t || '').trim().toLowerCase();
  const match = s.match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/);
  if (!match) return Number.MAX_SAFE_INTEGER;
  let hh = Number(match[1]);
  const mm = Number(match[2]);
  const meridiem = match[3];
  if (meridiem === 'pm' && hh < 12) hh += 12;
  if (meridiem === 'am' && hh === 12) hh = 0;
  return hh * 60 + mm;
}

export function sortTimes(times) {
  return [...(Array.isArray(times) ? times : [])].sort(
    (a, b) => timeToMinutes(a) - timeToMinutes(b)
  );
}

function hasAnyDateKey(st) {
  return !!(st?.timesByDate && Object.keys(st.timesByDate).length > 0);
}

export function getTimesForDate(st, dateId) {
  const dated = st?.timesByDate?.[dateId];
  if (Array.isArray(dated) && dated.length > 0) {
    return sortTimes(dated);
  }
  return sortTimes(st?.times);
}

function matchesFormatFilter(movie, st, fmt) {
  if (!fmt) return true;
  const f = fmt.toLowerCase();
  const hay = [
    st?.format || '',
    st?.label || '',
    st?.cinema || '',
    st?.cinemaId || '',
    Array.isArray(st?.tags) ? st.tags.join(' ') : '',
    movie?.title || '',
    movie?.subtitle || '',
  ]
    .join(' ')
    .toLowerCase();

  if (f === 'q&a') {
    return (
      hay.includes('q&a') ||
      hay.includes('q & a') ||
      hay.includes('q and a') ||
      hay.includes('qa')
    );
  }
  if (f === 'imax') {
    return hay.includes('imax');
  }
  return hay.includes(f);
}

export function openBookingUrl(stOrUrl) {
  const normalized = resolveBookingUrl(stOrUrl);
  if (!normalized) return;
  Linking.openURL(normalized).catch((err) =>
    console.warn('Could not open booking URL:', normalized, err)
  );
}

function SeatSignalBadge({ signal }) {
  const normalized =
    typeof signal === 'string' ? signal.trim().toLowerCase() : '';
  const meta = SEAT_SIGNAL_META[normalized];
  if (!meta) return null;

  return (
    <View style={[styles.seatSignalBadge, { backgroundColor: meta.bg }]}>
      <Text style={[styles.seatSignalText, { color: meta.color }]}>
        {meta.label}
      </Text>
    </View>
  );
}

function extractMovieArray(json) {
  if (Array.isArray(json)) return json;
  if (!json || typeof json !== 'object') return [];
  const citiesObj =
    json.cities && typeof json.cities === 'object' ? json.cities : null;
  if (citiesObj) {
    const melKey = Object.keys(citiesObj).find((k) =>
      ['melbourne', 'greater melbourne', 'vic', 'australia'].includes(
        k.toLowerCase()
      )
    );
    if (melKey && Array.isArray(citiesObj[melKey])) return citiesObj[melKey];
    if (melKey && Array.isArray(citiesObj[melKey]?.movies))
      return citiesObj[melKey].movies;
    const firstCityVal = Object.values(citiesObj).find((v) => Array.isArray(v));
    if (firstCityVal) return firstCityVal;
  }
  for (const key of ['melbourne', 'Melbourne', 'movies', 'results', 'items']) {
    if (Array.isArray(json[key])) return json[key];
  }
  if (json.data && typeof json.data === 'object') {
    return extractMovieArray(json.data);
  }
  return [];
}

async function fetchTmdbStill(movie) {
  if (!TMDB_API_KEY) return '';
  const title = movie?.title;
  const tmdbId = movie?.tmdbId || movie?.tmdb_id;
  try {
    if (tmdbId) {
      const detailUrl = `https://api.themoviedb.org/3/movie/${tmdbId}?api_key=${TMDB_API_KEY}&language=en-AU`;
      const res = await fetch(detailUrl);
      if (res.ok) {
        const d = await res.json();
        if (d?.backdrop_path) return `${TMDB_IMG_BASE}${d.backdrop_path}`;
        if (d?.poster_path) return `${TMDB_IMG_BASE}${d.poster_path}`;
      } else {
        console.warn(`TMDB detail HTTP ${res.status} for ${tmdbId}`);
      }
    }
    if (!title) return '';
    const url = `https://api.themoviedb.org/3/search/movie?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(
      title
    )}&region=AU&include_adult=false`;
    const res = await fetch(url);
    if (!res.ok) {
      console.warn(`TMDB search HTTP ${res.status} for "${title}"`);
      return '';
    }
    const data = await res.json();
    const hit = data?.results?.[0];
    if (!hit) return '';
    if (hit.backdrop_path) return `${TMDB_IMG_BASE}${hit.backdrop_path}`;
    if (hit.poster_path) return `${TMDB_IMG_BASE}${hit.poster_path}`;
    return '';
  } catch (err) {
    console.warn(`TMDB fetch error for "${title}":`, err?.message || err);
    return '';
  }
}

// Reusable hook for swipe-down-to-dismiss bottom sheets
function useSwipeToClose(visible, onClose) {
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      translateY.setValue(0);
    }
  }, [visible, translateY]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => g.dy > 4,
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) translateY.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 110 || g.vy > 0.7) {
          Animated.timing(translateY, {
            toValue: 600,
            duration: 180,
            useNativeDriver: true,
          }).start(() => {
            onClose();
            translateY.setValue(0);
          });
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  return { translateY, panHandlers: panResponder.panHandlers };
}

// ---------------------------------------------------------------------------
// Main App
// ---------------------------------------------------------------------------
export default function App() {
  const DATES = useMemo(() => buildUpcomingDates(7), []);
  const initialDate = DATES[0]?.id || '';

  const [activeTab, setActiveTab] = useState('films');
  const [selectedCity, setSelectedCity] = useState('Melbourne');
  const [cityModalOpen, setCityModalOpen] = useState(false);

  const [movies, setMovies] = useState([]);
  const [updatedAt, setUpdatedAt] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [selectedFormat, setSelectedFormat] = useState(null);
  const [curationFilter, setCurationFilter] = useState('new');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedMovie, setSelectedMovie] = useState(null);
  const [modalDate, setModalDate] = useState(initialDate);

  const [selectedCinema, setSelectedCinema] = useState(null);
  const [cinemaModalDate, setCinemaModalDate] = useState(initialDate);

  const [favouriteCinemaIds, setFavouriteCinemaIds] = useState({});

  const [upcomingTickets, setUpcomingTickets] = useState({});
  const [wantToSee, setWantToSee] = useState({});

  const movieSwipe = useSwipeToClose(!!selectedMovie, () =>
    setSelectedMovie(null)
  );
  const cinemaSwipe = useSwipeToClose(!!selectedCinema, () =>
    setSelectedCinema(null)
  );

  const toggleFavouriteCinema = (cinemaId) => {
    setFavouriteCinemaIds((prev) => ({
      ...prev,
      [cinemaId]: !prev[cinemaId],
    }));
  };

  const toggleTicketBought = (movie) => {
    setUpcomingTickets((prev) => {
      const next = { ...prev };
      if (next[movie.id]) {
        delete next[movie.id];
      } else {
        const firstShow = movie.showtimes?.[0];
        next[movie.id] = {
          id: movie.id,
          title: movie.title,
          still: movie.still,
          cinema: firstShow?.cinema || 'Selected Cinema',
          date: selectedDate,
          time: sortTimes(firstShow?.times)[0] || 'Check ticket',
        };
      }
      return next;
    });
  };

  const toggleWantToSee = (movie) => {
    setWantToSee((prev) => {
      const next = { ...prev };
      if (next[movie.id]) {
        delete next[movie.id];
      } else {
        next[movie.id] = {
          id: movie.id,
          title: movie.title,
          still: movie.still,
        };
      }
      return next;
    });
  };

  const loadShowtimes = useCallback(async (isPullRefresh = false) => {
    if (isPullRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError('');
    try {
      const cacheBustUrl = `${SHOWTIMES_URL}${
        SHOWTIMES_URL.includes('?') ? '&' : '?'
      }t=${Date.now()}`;
      const res = await fetch(cacheBustUrl, { cache: 'no-store' });
      const text = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const json = JSON.parse(text);
      const rawList = extractMovieArray(json);

      const normalized = rawList.map((m, idx) => {
        const existingStill =
          m.still ||
          m.backdrop ||
          m.backdropUrl ||
          m.backdrop_path ||
          m.image ||
          m.poster ||
          '';
        const resolvedStill = existingStill.startsWith('/')
          ? `${TMDB_IMG_BASE}${existingStill}`
          : existingStill;

        const rawShowtimes = Array.isArray(m.showtimes)
          ? m.showtimes
          : Array.isArray(m.sessions)
          ? m.sessions
          : [];

        return {
          id: String(m.id || m.tmdbId || m.tmdb_id || `mov-${idx}`),
          title: m.title || m.name || 'Untitled',
          subtitle:
            m.subtitle ||
            [m.year, m.director, m.runtime].filter(Boolean).join(' · '),
          overview: m.overview || m.synopsis || '',
          _needsStill: !resolvedStill,
          _rawMovie: m,
          still: resolvedStill || FALLBACK_STILL,
          showtimes: rawShowtimes.map((st) => ({
            ...st,
            cinemaId: st.cinemaId || st.venueId || '',
            cinema:
              st.cinema ||
              st.venue ||
              VENUE_NAMES[st.cinemaId] ||
              'Melbourne Cinema',
            label: st.label || st.suburb || VENUE_SUBURBS[st.cinemaId] || '',
            url: resolveBookingUrl(st),
            times: sortTimes(Array.isArray(st.times) ? st.times : []),
            seatSignal: st.seatSignal || st.seat_signal || 'unknown',
          })),
        };
      });

      setMovies(normalized);
      setUpdatedAt(json?.updatedAt || json?.generatedAt || '');
      setLoading(false);
      setRefreshing(false);

      if (TMDB_API_KEY) {
        const needsFetch = normalized.filter((item) => item._needsStill);
        const stillCache = new Map();

        (async () => {
          const BATCH_SIZE = 5;
          for (let i = 0; i < needsFetch.length; i += BATCH_SIZE) {
            const batch = needsFetch.slice(i, i + BATCH_SIZE);
            const updates = new Map();

            await Promise.all(
              batch.map(async (item) => {
                const key = String(
                  item._rawMovie?.tmdbId ||
                    item._rawMovie?.tmdb_id ||
                    item.title
                );
                let url = stillCache.get(key);
                if (url === undefined) {
                  url = await fetchTmdbStill(item._rawMovie);
                  stillCache.set(key, url || '');
                }
                if (url) updates.set(item.id, url);
              })
            );

            if (updates.size > 0) {
              setMovies((prev) =>
                prev.map((curr) =>
                  updates.has(curr.id)
                    ? { ...curr, still: updates.get(curr.id) }
                    : curr
                )
              );
            }

            await new Promise((r) => setTimeout(r, 150));
          }
        })();
      }
    } catch (err) {
      setError(
        `Could not load live showtimes (${err?.message || 'network error'}).`
      );
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadShowtimes(false);
  }, [loadShowtimes]);

  const allCinemas = useMemo(() => {
    const map = new Map();
    Object.keys(VENUE_URLS).forEach((id) => {
      map.set(id, {
        cinemaId: id,
        cinema: VENUE_NAMES[id] || id,
        label: VENUE_SUBURBS[id] || '',
        url: VENUE_URLS[id],
        movieCount: 0,
      });
    });

    movies.forEach((m) => {
      (m.showtimes || []).forEach((st) => {
        const key = st.cinemaId || st.cinema;
        if (!key) return;
        const existing = map.get(key) || {
          cinemaId: st.cinemaId || key,
          cinema: st.cinema,
          label: st.label || VENUE_SUBURBS[st.cinemaId] || '',
          url: resolveBookingUrl(st),
          movieCount: 0,
        };
        existing.movieCount += 1;
        map.set(key, existing);
      });
    });

    return Array.from(map.values()).sort((a, b) => {
      const aFav = !!favouriteCinemaIds[a.cinemaId];
      const bFav = !!favouriteCinemaIds[b.cinemaId];
      if (aFav !== bFav) return aFav ? -1 : 1;

      const aLive = a.movieCount > 0;
      const bLive = b.movieCount > 0;
      if (aLive !== bLive) return aLive ? -1 : 1;

      if (a.movieCount !== b.movieCount) return b.movieCount - a.movieCount;
      return a.cinema.localeCompare(b.cinema);
    });
  }, [movies, favouriteCinemaIds]);

  const favouriteCount = useMemo(
    () => allCinemas.filter((c) => !!favouriteCinemaIds[c.cinemaId]).length,
    [allCinemas, favouriteCinemaIds]
  );

  const curatedBuckets = useMemo(() => curateHomepageMovies(movies), [movies]);

  const filteredMovies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const baseList =
      curationFilter === 'new'
        ? curatedBuckets.featured
        : curatedBuckets.repertory;

    const dateHasAnyFeedMatches = baseList.some((m) =>
      (m.showtimes || []).some(
        (s) =>
          Array.isArray(s?.timesByDate?.[selectedDate]) &&
          s.timesByDate[selectedDate].length > 0
      )
    );

    return baseList.filter((m) => {
      if (dateHasAnyFeedMatches) {
        const hasDatedSession = (m.showtimes || []).some(
          (s) =>
            Array.isArray(s?.timesByDate?.[selectedDate]) &&
            s.timesByDate[selectedDate].length > 0
        );
        // Fall back to s.times even if timesByDate exists for a different date (e.g. HOYTS)
        const hasFallbackSession = (m.showtimes || []).some(
          (s) => Array.isArray(s?.times) && s.times.length > 0
        );
        if (!hasDatedSession && !hasFallbackSession) return false;
      }

      if (q) {
        const inTitle = m.title.toLowerCase().includes(q);
        const inCinema = (m.showtimes || []).some((s) =>
          (s.cinema || '').toLowerCase().includes(q)
        );
        if (!inTitle && !inCinema) return false;
      }
      if (selectedFormat) {
        const matchesFmt = (m.showtimes || []).some((s) =>
          matchesFormatFilter(m, s, selectedFormat)
        );
        if (!matchesFmt) return false;
      }
      return true;
    });
  }, [curatedBuckets, curationFilter, searchQuery, selectedFormat, selectedDate]);

  const modalShowtimes = useMemo(() => {
    if (!selectedMovie) return [];
    const byCinema = new Map();

    (selectedMovie.showtimes || []).forEach((st) => {
      const key = st.cinemaId || st.cinema;
      if (!key) return;
      byCinema.set(key, st);
    });

    Object.keys(VENUE_URLS).forEach((id) => {
      const name = VENUE_NAMES[id] || id;
      const alreadyHas =
        byCinema.has(id) ||
        Array.from(byCinema.values()).some(
          (st) => (st.cinema || '').toLowerCase() === name.toLowerCase()
        );
      if (!alreadyHas) {
        byCinema.set(id, {
          cinemaId: id,
          cinema: name,
          label: VENUE_SUBURBS[id] || '',
          url: VENUE_URLS[id],
          times: [],
          seatSignal: 'unknown',
        });
      }
    });

    return Array.from(byCinema.values()).sort((a, b) => {
      const aFav = !!favouriteCinemaIds[a.cinemaId];
      const bFav = !!favouriteCinemaIds[b.cinemaId];
      if (aFav !== bFav) return aFav ? -1 : 1;
      const aHasTimes = getTimesForDate(a, modalDate).length > 0;
      const bHasTimes = getTimesForDate(b, modalDate).length > 0;
      if (aHasTimes !== bHasTimes) return aHasTimes ? -1 : 1;
      return (a.cinema || '').localeCompare(b.cinema || '');
    });
  }, [selectedMovie, favouriteCinemaIds, modalDate]);

  const cinemaMovies = useMemo(() => {
    if (!selectedCinema) return [];
    const results = [];
    movies.forEach((m) => {
      const match = (m.showtimes || []).find(
        (st) =>
          (st.cinemaId === selectedCinema.cinemaId ||
            (st.cinema || '').toLowerCase() ===
              (selectedCinema.cinema || '').toLowerCase()) &&
          getTimesForDate(st, cinemaModalDate).length > 0
      );
      if (match) {
        results.push({ movie: m, showtime: match });
      }
    });
    return results;
  }, [selectedCinema, movies, cinemaModalDate]);

  const openMovieModal = (movie) => {
    setModalDate(selectedDate || initialDate);
    setSelectedMovie(movie);
  };

  const openCinemaModal = (cinema) => {
    setCinemaModalDate(selectedDate || initialDate);
    setSelectedCinema(cinema);
  };

  const cityEvents = useMemo(
    () => SAMPLE_EVENTS.filter((e) => e.city === selectedCity),
    [selectedCity]
  );

  const renderMovieCard = ({ item }) => {
    const sortedCardShowtimes = [...(item.showtimes || [])]
      .filter((st) => getTimesForDate(st, selectedDate).length > 0)
      .sort((a, b) => {
        const aFav = !!favouriteCinemaIds[a.cinemaId];
        const bFav = !!favouriteCinemaIds[b.cinemaId];
        if (aFav !== bFav) return aFav ? -1 : 1;
        return 0;
      });

    return (
      <View style={styles.card}>
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => openMovieModal(item)}
        >
          <ImageBackground
            source={{ uri: item.still || FALLBACK_STILL }}
            style={styles.cardImage}
            imageStyle={styles.cardImageRadius}
          >
            <View style={styles.cardOverlay}>
              <Text style={styles.cardTitle} numberOfLines={2}>
                {item.title}
              </Text>
              {!!item.subtitle && (
                <Text style={styles.cardSubtitle} numberOfLines={1}>
                  {item.subtitle}
                </Text>
              )}
            </View>
          </ImageBackground>
        </TouchableOpacity>

        <View style={styles.showtimeTable}>
          {sortedCardShowtimes.slice(0, 3).map((st, sIdx) => {
            const timesForDate = getTimesForDate(st, selectedDate);
            const isFav = !!favouriteCinemaIds[st.cinemaId];
            return (
              <View
                key={`${selectedDate}-${st.cinemaId || st.cinema}-${sIdx}`}
                style={styles.showtimeLine}
              >
                <View
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  {isFav && <Ionicons name="star" size={12} color="#8B3420" />}
                  <Text style={styles.showtimeVenue} numberOfLines={1}>
                    {st.cinema}
                  </Text>
                </View>
                {timesForDate.length > 0 && (
                  <View style={styles.pillRow}>
                    {timesForDate.slice(0, 3).map((time, tIdx) => (
                      <TouchableOpacity
                        key={`${selectedDate}-${st.cinemaId || st.cinema}-${time}-${tIdx}`}
                        onPress={() => openBookingUrl(st)}
                        activeOpacity={0.7}
                        style={styles.timePill}
                      >
                        <Text style={styles.showtimeMono}>{time}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  const renderCinemaRow = ({ item }) => {
    const isFav = !!favouriteCinemaIds[item.cinemaId];
    return (
      <TouchableOpacity
        style={styles.cinemaRow}
        activeOpacity={0.8}
        onPress={() => openCinemaModal(item)}
      >
        <TouchableOpacity
          onPress={() => toggleFavouriteCinema(item.cinemaId)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.starBtn}
        >
          <Ionicons
            name={isFav ? 'star' : 'star-outline'}
            size={20}
            color={isFav ? '#8B3420' : '#9B9284'}
          />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.cinemaName}>{item.cinema}</Text>
          <Text style={styles.cinemaSub}>
            {[
              item.label,
              item.movieCount > 0
                ? `${item.movieCount} films playing`
                : 'View program',
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </View>
        <View style={styles.visitBadge}>
          <Text style={styles.visitBadgeText}>TIMES →</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F0E8" />

      <View style={styles.header}>
        <Text style={styles.brand}>AMITY</Text>
        <TouchableOpacity
          style={styles.cityPill}
          activeOpacity={0.8}
          onPress={() => setCityModalOpen(true)}
        >
          <Text style={styles.cityPillText}>{selectedCity}</Text>
          <Ionicons name="chevron-down" size={14} color="#171512" />
        </TouchableOpacity>
      </View>

      {activeTab === 'films' && (
        <View style={{ flex: 1 }}>
          <View style={styles.dateStripWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.dateStripContent}
            >
              {DATES.map((d) => {
                const active = d.id === selectedDate;
                return (
                  <TouchableOpacity
                    key={d.id}
                    onPress={() => setSelectedDate(d.id)}
                    style={[styles.datePill, active && styles.datePillActive]}
                  >
                    <Text
                      style={[styles.dateDay, active && styles.dateTextActive]}
                    >
                      {d.day} {d.date}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          <View style={styles.controlsWrap}>
            <View style={styles.searchBar}>
              <Ionicons name="search" size={16} color="#848378" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search films, cinemas..."
                placeholderTextColor="#848378"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              {CURATION_FILTERS.map((opt) => {
                const active = opt.key === curationFilter;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => setCurationFilter(opt.key)}
                    style={[
                      styles.filterChip,
                      active && styles.curationChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        active && styles.filterChipTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              {FORMAT_FILTERS.map((fmt) => {
                const active = fmt === selectedFormat;
                return (
                  <TouchableOpacity
                    key={fmt}
                    onPress={() => setSelectedFormat(active ? null : fmt)}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        active && styles.filterChipTextActive,
                      ]}
                    >
                      {fmt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color="#8B3420" />
              <Text style={styles.mutedText}>Loading Melbourne showtimes…</Text>
            </View>
          ) : error ? (
            <View style={styles.center}>
              <Text style={styles.mutedText}>{error}</Text>
              <TouchableOpacity
                style={styles.retryBtn}
                onPress={() => loadShowtimes(false)}
              >
                <Text style={styles.retryBtnText}>RETRY</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={filteredMovies}
              extraData={{
                selectedDate,
                favouriteCinemaIds,
                curationFilter,
                selectedFormat,
              }}
              keyExtractor={(item) => item.id}
              renderItem={renderMovieCard}
              refreshing={refreshing}
              onRefresh={() => loadShowtimes(true)}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={
                <View style={styles.center}>
                  <Text style={styles.mutedText}>
                    No films match your current date or filters.
                  </Text>
                </View>
              }
              ListFooterComponent={
                updatedAt ? (
                  <Text style={styles.updatedFoot}>
                    Updated {new Date(updatedAt).toLocaleString()}
                  </Text>
                ) : null
              }
            />
          )}
        </View>
      )}

      {activeTab === 'cinemas' && (
        <FlatList
          data={allCinemas}
          extraData={favouriteCinemaIds}
          keyExtractor={(item) => item.cinemaId || item.cinema}
          renderItem={renderCinemaRow}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <Text style={styles.sectionSubHeader}>
              Tap a cinema to see all sessions, or star favourites to pin them first.
            </Text>
          }
        />
      )}

      {activeTab === 'events' && (
        <ScrollView contentContainerStyle={styles.listContent}>
          {cityEvents.length === 0 ? (
            <View style={styles.cardBox}>
              <Text style={styles.cardBoxTitle}>
                No events in {selectedCity}
              </Text>
              <Text style={styles.mutedText}>
                Switch to Melbourne using the city pill at the top to preview upcoming seasons.
              </Text>
            </View>
          ) : (
            cityEvents.map((ev) => (
              <TouchableOpacity
                key={ev.id}
                style={styles.card}
                activeOpacity={0.9}
                onPress={() => openBookingUrl(ev.url)}
              >
                <ImageBackground
                  source={{ uri: ev.poster }}
                  style={styles.cardImage}
                  imageStyle={styles.cardImageRadius}
                >
                  <View style={styles.cardOverlay}>
                    <Text style={styles.eventBadge}>{ev.tag}</Text>
                    <Text style={styles.cardTitle}>{ev.title}</Text>
                    <Text style={styles.cardSubtitle}>
                      {ev.venue} · {ev.dateLabel}
                    </Text>
                  </View>
                </ImageBackground>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}

      {activeTab === 'profile' && (
        <ScrollView contentContainerStyle={styles.listContent}>
          <View style={styles.profileHeaderCard}>
            <View style={styles.avatarCircle}>
              <Ionicons name="person" size={28} color="#171512" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.profileHeading}>Your Cinema Profile</Text>
              <Text style={styles.profileSub}>
                {favouriteCount} favourite cinemas ·{' '}
                {Object.keys(wantToSee).length} saved
              </Text>
            </View>
          </View>

          <View style={styles.profileSection}>
            <Text style={styles.sectionLabel}>CITY</Text>
            <View style={styles.cityRowProfile}>
              <View
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
              >
                <Ionicons name="location-outline" size={18} color="#171512" />
                <Text style={styles.cityProfileValue}>{selectedCity}, AU</Text>
              </View>
              <TouchableOpacity
                style={styles.changeCityBtn}
                onPress={() => setCityModalOpen(true)}
              >
                <Text style={styles.changeCityBtnText}>Change →</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.profileSection}>
            <Text style={styles.sectionLabel}>UPCOMING SCREENINGS</Text>
            <Text style={styles.sectionHint}>
              Movies you’ve bought tickets to
            </Text>
            {Object.values(upcomingTickets).length === 0 ? (
              <Text style={styles.emptySmall}>
                No upcoming tickets yet. Open any film and tap “Bought Tickets”.
              </Text>
            ) : (
              Object.values(upcomingTickets).map((t) => (
                <View key={t.id} style={styles.ticketCard}>
                  <Image source={{ uri: t.still }} style={styles.ticketThumb} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.ticketTitle} numberOfLines={1}>
                      {t.title}
                    </Text>
                    <Text style={styles.ticketSub} numberOfLines={1}>
                      {t.cinema} · {t.time}
                    </Text>
                  </View>
                  <Ionicons name="ticket-outline" size={20} color="#8B3420" />
                </View>
              ))
            )}
          </View>

          <View style={styles.profileSection}>
            <Text style={styles.sectionLabel}>WANT TO SEE</Text>
            <Text style={styles.sectionHint}>Movies you plan on seeing</Text>
            {Object.values(wantToSee).length === 0 ? (
              <Text style={styles.emptySmall}>
                Your watchlist is empty. Open any film and tap “Want to See”.
              </Text>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 12, paddingTop: 8 }}
              >
                {Object.values(wantToSee).map((w) => (
                  <View key={w.id} style={styles.wantCard}>
                    <Image source={{ uri: w.still }} style={styles.wantThumb} />
                    <Text style={styles.wantTitle} numberOfLines={2}>
                      {w.title}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </ScrollView>
      )}

      <View style={styles.navOuter}>
        <View style={styles.navPill}>
          {[
            {
              key: 'films',
              label: 'FILMS',
              icon: 'film-outline',
              activeIcon: 'film',
            },
            {
              key: 'cinemas',
              label: 'CINEMAS',
              icon: 'ticket-outline',
              activeIcon: 'ticket',
            },
            {
              key: 'events',
              label: 'EVENTS',
              icon: 'calendar-outline',
              activeIcon: 'calendar',
            },
            {
              key: 'profile',
              label: 'PROFILE',
              icon: 'person-outline',
              activeIcon: 'person',
            },
          ].map((tab) => {
            const active = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={styles.navItem}
                activeOpacity={0.8}
                onPress={() => setActiveTab(tab.key)}
              >
                <Ionicons
                  name={active ? tab.activeIcon : tab.icon}
                  size={20}
                  color={active ? '#8B3420' : '#4A433B'}
                />
                <Text
                  style={[styles.navLabel, active && styles.navLabelActive]}
                >
                  {tab.label}
                </Text>
                {active && <View style={styles.navDot} />}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <Modal
        visible={!!selectedMovie}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedMovie(null)}
      >
        <View style={styles.modalOverlay}>
          <Animated.View
            style={[
              styles.modalSheet,
              { transform: [{ translateY: movieSwipe.translateY }] },
            ]}
          >
            {selectedMovie && (
              <>
                <View {...movieSwipe.panHandlers}>
                  <View style={styles.modalHandle} />
                  <View style={styles.modalHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalTitle} numberOfLines={2}>
                        {selectedMovie.title}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => setSelectedMovie(null)}
                      style={styles.closeBtn}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.closeBtnText}>CLOSE</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {!!selectedMovie.subtitle && (
                  <Text style={styles.modalMeta}>{selectedMovie.subtitle}</Text>
                )}
                {!!selectedMovie.overview && (
                  <Text style={styles.modalOverview} numberOfLines={3}>
                    {selectedMovie.overview}
                  </Text>
                )}

                <View style={styles.modalActionRow}>
                  <TouchableOpacity
                    style={[
                      styles.modalActionBtn,
                      upcomingTickets[selectedMovie.id] &&
                        styles.modalActionBtnActive,
                    ]}
                    onPress={() => toggleTicketBought(selectedMovie)}
                  >
                    <Ionicons
                      name={
                        upcomingTickets[selectedMovie.id]
                          ? 'ticket'
                          : 'ticket-outline'
                      }
                      size={15}
                      color={
                        upcomingTickets[selectedMovie.id]
                          ? '#F4F0E8'
                          : '#171512'
                      }
                    />
                    <Text
                      style={[
                        styles.modalActionText,
                        upcomingTickets[selectedMovie.id] &&
                          styles.modalActionTextActive,
                      ]}
                    >
                      {upcomingTickets[selectedMovie.id]
                        ? 'Ticket Saved'
                        : 'Bought Tickets'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.modalActionBtn,
                      wantToSee[selectedMovie.id] && styles.modalActionBtnActive,
                    ]}
                    onPress={() => toggleWantToSee(selectedMovie)}
                  >
                    <Ionicons
                      name={
                        wantToSee[selectedMovie.id]
                          ? 'bookmark'
                          : 'bookmark-outline'
                      }
                      size={15}
                      color={
                        wantToSee[selectedMovie.id] ? '#F4F0E8' : '#171512'
                      }
                    />
                    <Text
                      style={[
                        styles.modalActionText,
                        wantToSee[selectedMovie.id] &&
                          styles.modalActionTextActive,
                      ]}
                    >
                      {wantToSee[selectedMovie.id]
                        ? 'In Watchlist'
                        : 'Want to See'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.modalDateWrap}>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 10 }}
                  >
                    {DATES.map((d) => {
                      const active = d.id === modalDate;
                      return (
                        <TouchableOpacity
                          key={d.id}
                          onPress={() => setModalDate(d.id)}
                          style={[
                            styles.datePill,
                            active && styles.datePillActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.dateDay,
                              active && styles.dateTextActive,
                            ]}
                          >
                            {d.day} {d.date}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  style={{ maxHeight: 340 }}
                >
                  {modalShowtimes.map((st, sIdx) => {
                    const timesForDate = getTimesForDate(st, modalDate);
                    const isFav = !!favouriteCinemaIds[st.cinemaId];
                    return (
                      <View
                        key={`${modalDate}-${st.cinemaId || st.cinema}-${sIdx}`}
                        style={styles.modalShowtimeRow}
                      >
                        <View style={styles.modalVenueHeader}>
                          <TouchableOpacity
                            onPress={() => toggleFavouriteCinema(st.cinemaId)}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            style={{ marginRight: 6 }}
                          >
                            <Ionicons
                              name={isFav ? 'star' : 'star-outline'}
                              size={16}
                              color={isFav ? '#8B3420' : '#9B9284'}
                            />
                          </TouchableOpacity>
                          <Text style={styles.showtimeVenue} numberOfLines={1}>
                            {st.cinema}
                          </Text>
                          {!!st.format && (
                            <Text style={styles.venueFormatTag}>
                              [{st.format.toUpperCase()}]
                            </Text>
                          )}
                          <SeatSignalBadge signal={st.seatSignal} />
                        </View>

                        {timesForDate.length > 0 ? (
                          <View style={styles.modalPillWrap}>
                            {timesForDate.map((time, tIdx) => (
                              <TouchableOpacity
                                key={`${modalDate}-${st.cinemaId || st.cinema}-${time}-${tIdx}`}
                                onPress={() => openBookingUrl(st)}
                                activeOpacity={0.7}
                                style={styles.modalTimePill}
                              >
                                <Text style={styles.showtimeMono}>{time}</Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        ) : (
                          <TouchableOpacity
                            onPress={() => openBookingUrl(st)}
                            activeOpacity={0.75}
                            style={[
                              styles.visitBadge,
                              { alignSelf: 'flex-start', marginLeft: 22 },
                            ]}
                          >
                            <Text style={styles.visitBadgeText}>
                              CHECK TIMES →
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    );
                  })}

                  <Text style={styles.seatDisclaimer}>
                    Availability hints are best-effort from automated checks;
                    confirm live seats at checkout.
                  </Text>
                </ScrollView>
              </>
            )}
          </Animated.View>
        </View>
      </Modal>

      <Modal
        visible={!!selectedCinema}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedCinema(null)}
      >
        <View style={styles.modalOverlay}>
          <Animated.View
            style={[
              styles.modalSheet,
              { transform: [{ translateY: cinemaSwipe.translateY }] },
            ]}
          >
            {selectedCinema && (
              <>
                <View {...cinemaSwipe.panHandlers}>
                  <View style={styles.modalHandle} />
                  <View style={styles.modalHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalTitle} numberOfLines={2}>
                        {selectedCinema.cinema}
                      </Text>
                      {!!selectedCinema.label && (
                        <Text style={styles.modalMeta}>
                          {selectedCinema.label}
                        </Text>
                      )}
                    </View>
                    <TouchableOpacity
                      onPress={() => setSelectedCinema(null)}
                      style={styles.closeBtn}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.closeBtnText}>CLOSE</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.modalDateWrap}>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 10 }}
                  >
                    {DATES.map((d) => {
                      const active = d.id === cinemaModalDate;
                      return (
                        <TouchableOpacity
                          key={d.id}
                          onPress={() => setCinemaModalDate(d.id)}
                          style={[
                            styles.datePill,
                            active && styles.datePillActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.dateDay,
                              active && styles.dateTextActive,
                            ]}
                          >
                            {d.day} {d.date}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  style={{ maxHeight: 380 }}
                >
                  {cinemaMovies.length === 0 ? (
                    <Text style={styles.mutedText}>
                      No sessions listed for this venue on this date.
                    </Text>
                  ) : (
                    cinemaMovies.map(({ movie, showtime }, idx) => {
                      const timesForDate = getTimesForDate(
                        showtime,
                        cinemaModalDate
                      );
                      return (
                        <View
                          key={`${cinemaModalDate}-${movie.id}-${idx}`}
                          style={styles.modalShowtimeRow}
                        >
                          <View
                            style={{
                              flexDirection: 'row',
                              gap: 12,
                              alignItems: 'center',
                            }}
                          >
                            <Image
                              source={{ uri: movie.still || FALLBACK_STILL }}
                              style={styles.ticketThumb}
                            />
                            <View style={{ flex: 1 }}>
                              <View
                                style={{
                                  flexDirection: 'row',
                                  alignItems: 'center',
                                  flexWrap: 'wrap',
                                  gap: 4,
                                }}
                              >
                                <Text
                                  style={styles.showtimeVenue}
                                  numberOfLines={1}
                                >
                                  {movie.title}
                                </Text>
                                {!!showtime.format && (
                                  <Text style={styles.venueFormatTag}>
                                    [{showtime.format.toUpperCase()}]
                                  </Text>
                                )}
                                <SeatSignalBadge
                                  signal={showtime.seatSignal}
                                />
                              </View>
                            </View>
                          </View>

                          <View
                            style={[
                              styles.modalPillWrap,
                              { marginLeft: 0, marginTop: 10 },
                            ]}
                          >
                            {timesForDate.map((time, tIdx) => (
                              <TouchableOpacity
                                key={`${cinemaModalDate}-${movie.id}-${time}-${tIdx}`}
                                onPress={() => openBookingUrl(showtime)}
                                activeOpacity={0.7}
                                style={styles.modalTimePill}
                              >
                                <Text style={styles.showtimeMono}>{time}</Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        </View>
                      );
                    })
                  )}

                  <Text style={styles.seatDisclaimer}>
                    Availability hints are best-effort from automated checks;
                    confirm live seats at checkout.
                  </Text>
                </ScrollView>
              </>
            )}
          </Animated.View>
        </View>
      </Modal>

      <Modal
        visible={cityModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setCityModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.cityModalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choose Your City</Text>
              <TouchableOpacity
                onPress={() => setCityModalOpen(false)}
                style={styles.closeBtn}
              >
                <Text style={styles.closeBtnText}>DONE</Text>
              </TouchableOpacity>
            </View>
            <View style={{ marginTop: 14, gap: 10 }}>
              {CITIES.map((city) => {
                const active = city === selectedCity;
                return (
                  <TouchableOpacity
                    key={city}
                    style={[
                      styles.cityOptionRow,
                      active && styles.cityOptionRowActive,
                    ]}
                    onPress={() => {
                      setSelectedCity(city);
                      setCityModalOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.cityOptionText,
                        active && styles.cityOptionTextActive,
                      ]}
                    >
                      {city}
                    </Text>
                    {active && (
                      <Ionicons name="checkmark" size={18} color="#F4F0E8" />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F4F0E8',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  brand: {
    fontFamily: DISPLAY_FONT,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 1.5,
    color: '#171512',
  },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E8E1D5',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D4CCC0',
  },
  cityPillText: {
    fontFamily: BODY_FONT,
    fontSize: 13,
    fontWeight: '700',
    color: '#171512',
  },
  dateStripWrap: {
    paddingBottom: 10,
  },
  dateStripContent: {
    paddingHorizontal: 18,
    gap: 8,
  },
  datePill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#EDE7DC',
    borderWidth: 1,
    borderColor: '#D4CCC0',
  },
  datePillActive: {
    backgroundColor: '#8B3420',
    borderColor: '#8B3420',
  },
  dateDay: {
    fontFamily: BODY_FONT,
    fontSize: 12,
    fontWeight: '700',
    color: '#171512',
  },
  dateTextActive: {
    color: '#F4F0E8',
  },
  controlsWrap: {
    paddingHorizontal: 18,
    gap: 10,
    marginBottom: 8,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FBF8F3',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: '#D4CCC0',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#171512',
    padding: 0,
  },
  filterRow: {
    gap: 8,
    paddingBottom: 4,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#FBF8F3',
    borderWidth: 1,
    borderColor: '#D4CCC0',
  },
  curationChipActive: {
    backgroundColor: '#8B3420',
    borderColor: '#8B3420',
  },
  filterChipActive: {
    backgroundColor: '#171512',
    borderColor: '#171512',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#171512',
  },
  filterChipTextActive: {
    color: '#F4F0E8',
  },
  listContent: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 115,
  },
  sectionSubHeader: {
    fontSize: 13,
    color: '#5C574F',
    marginBottom: 12,
    lineHeight: 18,
  },
  card: {
    backgroundColor: '#FBF8F3',
    borderRadius: 16,
    marginBottom: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E4DDD0',
  },
  cardImage: {
    height: 190,
    justifyContent: 'flex-end',
  },
  cardImageRadius: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  cardOverlay: {
    backgroundColor: 'rgba(20, 18, 16, 0.56)',
    padding: 14,
  },
  cardTitle: {
    fontFamily: DISPLAY_FONT,
    color: '#FBF8F3',
    fontSize: 20,
    fontWeight: '800',
  },
  cardSubtitle: {
    color: '#E4DDD0',
    fontSize: 12,
    marginTop: 2,
  },
  eventBadge: {
    color: '#F4D0A4',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  showtimeTable: {
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  showtimeLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#ECE6DA',
    gap: 8,
  },
  showtimeVenue: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: '#171512',
  },
  pillRow: {
    flexDirection: 'row',
    gap: 6,
  },
  timePill: {
    backgroundColor: '#E4DDD0',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  showtimeMono: {
    fontSize: 12,
    fontWeight: '700',
    color: '#171512',
    fontVariant: ['tabular-nums'],
  },
  cinemaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FBF8F3',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E4DDD0',
    gap: 10,
  },
  starBtn: {
    paddingRight: 2,
  },
  cinemaName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#171512',
  },
  cinemaSub: {
    fontSize: 12,
    color: '#5C574F',
    marginTop: 2,
  },
  visitBadge: {
    backgroundColor: '#171512',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  visitBadgeText: {
    color: '#F4F0E8',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  cardBox: {
    backgroundColor: '#FBF8F3',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E4DDD0',
  },
  cardBoxTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#171512',
    marginBottom: 4,
  },
  profileHeaderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#E4DDD0',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#171512',
  },
  profileHeading: {
    fontFamily: DISPLAY_FONT,
    fontSize: 20,
    fontWeight: '800',
    color: '#171512',
  },
  profileSub: {
    fontSize: 13,
    color: '#5C574F',
    marginTop: 2,
  },
  profileSection: {
    backgroundColor: '#ECE5DA',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#D4CCC0',
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: '#5C574F',
    marginBottom: 6,
  },
  sectionHint: {
    fontSize: 12,
    color: '#5C574F',
    marginBottom: 10,
  },
  cityRowProfile: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cityProfileValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#171512',
  },
  changeCityBtn: {
    backgroundColor: '#D9CFC0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  changeCityBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#171512',
  },
  emptySmall: {
    fontSize: 13,
    color: '#5C574F',
    lineHeight: 18,
  },
  ticketCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FBF8F3',
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#D4CCC0',
  },
  ticketThumb: {
    width: 56,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#E4DDD0',
  },
  ticketTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#171512',
  },
  ticketSub: {
    fontSize: 12,
    color: '#5C574F',
    marginTop: 2,
  },
  wantCard: {
    width: 105,
  },
  wantThumb: {
    width: 105,
    height: 68,
    borderRadius: 10,
    backgroundColor: '#E4DDD0',
    marginBottom: 6,
  },
  wantTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#171512',
  },
  navOuter: {
    position: 'absolute',
    left: 18,
    right: 18,
    bottom: Platform.OS === 'ios' ? 24 : 16,
    alignItems: 'center',
  },
  navPill: {
    flexDirection: 'row',
    width: '100%',
    backgroundColor: '#FBF8F3',
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderWidth: 1.5,
    borderColor: '#D4CCC0',
    shadowColor: '#171512',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 8,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  navLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: '#4A433B',
  },
  navLabelActive: {
    color: '#8B3420',
    fontWeight: '800',
  },
  navDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#8B3420',
    marginTop: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(23, 21, 18, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#F4F0E8',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '88%',
  },
  cityModalSheet: {
    backgroundColor: '#F4F0E8',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 34,
  },
  modalHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#C8BFAF',
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  modalTitle: {
    flexShrink: 1,
    fontFamily: DISPLAY_FONT,
    fontSize: 22,
    fontWeight: '900',
    color: '#171512',
  },
  closeBtn: {
    backgroundColor: '#8B3420',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  closeBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  modalMeta: {
    fontSize: 12,
    color: '#5C574F',
    marginTop: 4,
  },
  modalOverview: {
    fontSize: 13.5,
    color: '#3D3730',
    marginTop: 8,
    lineHeight: 19,
  },
  modalActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  modalActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#E4DDD0',
    borderWidth: 1,
    borderColor: '#D4CCC0',
  },
  modalActionBtnActive: {
    backgroundColor: '#171512',
    borderColor: '#171512',
  },
  modalActionText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#171512',
  },
  modalActionTextActive: {
    color: '#F4F0E8',
  },
  modalDateWrap: {
    marginTop: 14,
    marginBottom: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#D4CCC0',
  },
  modalShowtimeRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E4DDD0',
  },
  modalVenueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  venueFormatTag: {
    fontSize: 11,
    fontWeight: '800',
    color: '#8B3420',
    marginLeft: 2,
  },
  seatSignalBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    marginLeft: 6,
    borderWidth: 1,
    borderColor: '#D4CCC0',
  },
  seatSignalText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  seatDisclaimer: {
    fontSize: 11,
    color: '#6E675D',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 6,
    lineHeight: 16,
  },
  modalPillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginLeft: 22,
  },
  modalTimePill: {
    backgroundColor: '#E4DDD0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  cityOptionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#FBF8F3',
    borderWidth: 1,
    borderColor: '#D4CCC0',
  },
  cityOptionRowActive: {
    backgroundColor: '#171512',
    borderColor: '#171512',
  },
  cityOptionText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#171512',
  },
  cityOptionTextActive: {
    color: '#F4F0E8',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  mutedText: {
    color: '#5C574F',
    fontSize: 13,
    marginTop: 8,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 14,
    backgroundColor: '#171512',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  retryBtnText: {
    color: '#F4F0E8',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  updatedFoot: {
    textAlign: 'center',
    color: '#8C8275',
    fontSize: 11,
    marginTop: 8,
  },
});