import getWatchedData from './library/getWatchedData';
import { isSameFilm } from './mediaType';

export default function removeStorageWatchedFilm(film) {
  const films = getWatchedData().filter(saved => !isSameFilm(saved, film));
  localStorage.setItem('filmsWatched', JSON.stringify(films));
}
