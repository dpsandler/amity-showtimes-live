const NEW_RELEASE_WINDOW_DAYS = 120;

export function getDaysSinceRelease(subtitle) {
  if (!subtitle || !/^\d{4}-\d{2}-\d{2}$/.test(subtitle)) return null;
  const released = new Date(`${subtitle}T00:00:00Z`).getTime();
  if (Number.isNaN(released)) return null;
  return (Date.now() - released) / (1000 * 60 * 60 * 24);
}

export function isHomepageFeatured(movie) {
  const venueCount = Array.isArray(movie.showtimes) ? movie.showtimes.length : 0;
  const ageDays = getDaysSinceRelease(movie.subtitle);

  // Exclude single-venue ACMI/archive entries unless recently released
  if (ageDays !== null && ageDays > NEW_RELEASE_WINDOW_DAYS && venueCount < 2) {
    return false;
  }

  // Keep anything released in the last 120 days, or playing across 2+ cinemas
  if (ageDays !== null && ageDays <= NEW_RELEASE_WINDOW_DAYS) return true;
  if (venueCount >= 2) return true;

  return false;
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

  // Sort featured: most cinemas first, then newest release date first
  featured.sort((a, b) => {
    const venueDiff = (b.showtimes?.length || 0) - (a.showtimes?.length || 0);
    if (venueDiff !== 0) return venueDiff;
    return (b.subtitle || "").localeCompare(a.subtitle || "");
  });

  // Sort repertory: most total sessions first
  repertory.sort((a, b) => {
    const count = (m) =>
      (m.showtimes || []).reduce((sum, s) => sum + (s.times?.length || 0), 0);
    return count(b) - count(a);
  });

  return { featured, repertory };
}