import getQueueData from './library/getQueueData';

export default function removeStorageQueueFilm(id) {
  const films = getQueueData().filter(film => film.id !== id);
  localStorage.setItem('filmsQueue', JSON.stringify(films));
}
