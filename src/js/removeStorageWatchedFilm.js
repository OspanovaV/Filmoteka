import getWatchedData from './library/getWatchedData';

export default function removeStorageWatchedFilm(id) {
  const films = getWatchedData().filter(film => film.id !== id);
  localStorage.setItem('filmsWatched', JSON.stringify(films));
}
