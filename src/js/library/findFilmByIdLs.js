import { getFilms, WATCHED, QUEUED } from './store';
import { isSameFilm } from '../mediaType';

export default function findFilmByIdLs(id, type) {
  return [...getFilms(QUEUED), ...getFilms(WATCHED)].find(film =>
    isSameFilm(film, { id, media_type: type })
  );
}
