import getQueueData from './getQueueData';
import getWatchedData from './getWatchedData';
import { isSameFilm } from '../mediaType';

export default function findFilmByIdLs(id, type) {
  return [...getQueueData(), ...getWatchedData()].find(film =>
    isSameFilm(film, { id, media_type: type })
  );
}
