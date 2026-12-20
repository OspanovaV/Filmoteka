import theMovieDbApi, { LANGUAGE } from '../fetchMovies';
import { getMediaType, isSameFilm } from '../mediaType';
import {
  WATCHED,
  QUEUED,
  LIBRARY_CHANGED,
  getFilms,
  replaceFilms,
  isSignedIn,
} from './store';

const LISTS = [WATCHED, QUEUED];

// Фільми, збережені до появи української версії, лежать у браузері англійською
export default async function translateSavedFilms() {
  if (isSignedIn()) return;
  const outdated = LISTS.flatMap(list => getFilms(list)).filter(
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
  // Поки перекладали, людина могла увійти, і списки вже інші
  if (!translated.length || isSignedIn()) return;

  LISTS.forEach(list => {
    const films = getFilms(list).map(
      film => translated.find(done => isSameFilm(done, film)) ?? film
    );
    replaceFilms(list, films);
  });
  document.dispatchEvent(new CustomEvent(LIBRARY_CHANGED));
}
