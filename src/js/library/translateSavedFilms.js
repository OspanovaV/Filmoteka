import theMovieDbApi, { LANGUAGE } from '../fetchMovies';
import { getMediaType, isSameFilm } from '../mediaType';
import { LIBRARY_CHANGED } from '../movieInfo';
import getWatchedData from './getWatchedData';
import getQueueData from './getQueueData';

const LISTS = [
  ['filmsWatched', getWatchedData],
  ['filmsQueue', getQueueData],
];

// Фільми, збережені до появи української версії, лежать у браузері англійською
export default async function translateSavedFilms() {
  const outdated = LISTS.flatMap(([, getFilms]) => getFilms()).filter(
    film => film.savedLanguage !== LANGUAGE
  );
  if (!outdated.length) return;

  const api = new theMovieDbApi();
  const translated = [];
  for (const film of outdated) {
    if (translated.some(done => isSameFilm(done, film))) continue;
    try {
      translated.push(await api.fetchOneMovie(film.id, getMediaType(film)));
    } catch (error) {
      // Лишаємо збережену версію, спробуємо наступного разу
      console.error(error);
    }
  }
  if (!translated.length) return;

  LISTS.forEach(([key, getFilms]) => {
    const films = getFilms().map(
      film => translated.find(done => isSameFilm(done, film)) ?? film
    );
    localStorage.setItem(key, JSON.stringify(films));
  });
  document.dispatchEvent(new CustomEvent(LIBRARY_CHANGED));
}
