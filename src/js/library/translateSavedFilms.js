import theMovieDbApi, { LANGUAGE } from '../fetchMovies';
import { LIBRARY_CHANGED } from '../movieInfo';
import getWatchedData from './getWatchedData';
import getQueueData from './getQueueData';

const LISTS = [
  ['filmsWatched', getWatchedData],
  ['filmsQueue', getQueueData],
];

// Фільми, збережені до появи української версії, лежать у браузері англійською
export default async function translateSavedFilms() {
  const outdatedIds = LISTS.flatMap(([, getFilms]) => getFilms())
    .filter(film => film.savedLanguage !== LANGUAGE)
    .map(film => film.id);
  if (!outdatedIds.length) return;

  const api = new theMovieDbApi();
  const translated = new Map();
  for (const id of new Set(outdatedIds)) {
    try {
      translated.set(id, await api.fetchOneMovie(id));
    } catch (error) {
      // Лишаємо збережену версію, спробуємо наступного разу
      console.error(error);
    }
  }
  if (!translated.size) return;

  LISTS.forEach(([key, getFilms]) => {
    const films = getFilms().map(film => translated.get(film.id) ?? film);
    localStorage.setItem(key, JSON.stringify(films));
  });
  document.dispatchEvent(new CustomEvent(LIBRARY_CHANGED));
}
