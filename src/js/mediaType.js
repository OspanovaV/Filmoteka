export const MOVIE = 'movie';
export const TV = 'tv';

const LS_MEDIA_TYPE_KEY = 'mediaType';

// Записи, збережені до появи серіалів, не мають типу, і всі вони фільми
export function getMediaType(film) {
  return film.media_type ?? MOVIE;
}

// У TMDB фільм і серіал можуть мати однаковий id
export function isSameFilm(a, b) {
  return String(a.id) === String(b.id) && getMediaType(a) === getMediaType(b);
}

export function getSelectedMediaType() {
  return localStorage.getItem(LS_MEDIA_TYPE_KEY) === TV ? TV : MOVIE;
}

export function saveSelectedMediaType(type) {
  localStorage.setItem(LS_MEDIA_TYPE_KEY, type);
}
