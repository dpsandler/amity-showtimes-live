const NEW_RELEASE_WINDOW_DAYS = 120;

export function getDaysSinceRelease(subtitle) {
  if (!subtitle) return null;
  const fullMatch = String(subtitle).match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (fullMatch) {
    const released = new Date(`${fullMatch[1]}T00:00:00Z`).getTime();
    if (!Number.isNaN(released)) {
      return (Date.now() - released) / (1000 * 60 * 60 * 24);
    }
  }
  const yearMatch = String(subtitle).match(/\b(19|20)\d{2}\b/);
  if (yearMatch && Number(yearMatch[0]) < new Date().getUTCFullYear()) {
    return 365;
  }
  return null;
}

export function isHomepageFeatured(movie) {
  const venueCount = Array.isArray(movie.showtimes) ? movie.showtimes.length : 0;
  const ageDays = getDaysSinceRelease(movie.subtitle);

  // If a real release date exists and it's older than 120 days, require 2+ venues
  if (ageDays !== null && ageDays > NEW_RELEASE_WINDOW_DAYS && venueCount < 2) {
    return false;
  }

  // If a real release date exists and it's recent, feature it
  if (ageDays !== null && ageDays <= NEW_RELEASE_WINDOW_DAYS) {
    return true;
  }

  // When subtitle is empty (like ACMI program pages), ONLY feature multi-venue releases
  return venueCount >= 2;
}

export function curateHomepageMovies(movies) {
  const featured = [];
  const repertory = [];

  for (const movie of movies || []) {
    if (isHomepageFeatured(movie)) {
      featured.push(movie);
    } else {
      repertory.push(movie);
    }
  }

  // Sort featured: most cinemas first, then most total sessions
  featured.sort((a, b) => {
    const venueDiff = (b.showtimes?.length || 0) - (a.showtimes?.length || 0);
    if (venueDiff !== 0) return venueDiff;
    const count = (m) =>
      (m.showtimes || []).reduce((sum, s) => sum + (s.times?.length || 0), 0);
    return count(b) - count(a);
  });

  // Sort repertory: most total sessions first
  repertory.sort((a, b) => {
    const count = (m) =>
      (m.showtimes || []).reduce((sum, s) => sum + (s.times?.length || 0), 0);
    return count(b) - count(a);
  });

  return { featured, repertory };
}