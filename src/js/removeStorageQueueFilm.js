import getQueueData from './library/getQueueData';
import { isSameFilm } from './mediaType';

export default function removeStorageQueueFilm(film) {
  const films = getQueueData().filter(saved => !isSameFilm(saved, film));
  localStorage.setItem('filmsQueue', JSON.stringify(films));
}
