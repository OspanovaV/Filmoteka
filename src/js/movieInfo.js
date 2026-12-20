import theMovieDbApi from './fetchMovies';
import createdCardFilm, { refsModal } from './markUpModal';

import addToWatchedFilm from './localStorageAddWatchedFilm';
import addToQueueFilm from './localStorageAddQueueFilm';
import removeStorageWatchedFilm from './removeStorageWatchedFilm';
import removeStorageQueueFilm from './removeStorageQueueFilm';
import spinner from './preLoader';
import notifyError from './notifyError';

import getWatchedData from './library/getWatchedData';
import getQueueData from './library/getQueueData';
import findFilmByIdLs from './library/findFilmByIdLs';

export const LIBRARY_CHANGED = 'library:changed';

const movieDbApi = new theMovieDbApi();

export function onCardFilmClick(e) {
  const card = e.target.closest('.film-card');
  if (!card) return;
  oneMovies(card.id);
}

export default async function oneMovies(id) {
  spinner.startSpinner();
  try {
    const film = findFilmByIdLs(id) ?? (await movieDbApi.fetchOneMovie(id));
    createdCardFilm(film);

    setupListButtons({
      film,
      btnAdd: document.getElementById('btn-w'),
      btnRemove: document.getElementById('btn-rw'),
      getFilms: getWatchedData,
      add: addToWatchedFilm,
      remove: removeStorageWatchedFilm,
    });
    setupListButtons({
      film,
      btnAdd: document.getElementById('btn-q'),
      btnRemove: document.getElementById('btn-rq'),
      getFilms: getQueueData,
      add: addToQueueFilm,
      remove: removeStorageQueueFilm,
    });
  } catch (error) {
    // Інакше у вікні лишився б попередньо відкритий фільм
    refsModal.modal.innerHTML = '';
    notifyError(error);
  } finally {
    spinner.removeSpinner();
  }
}

function setupListButtons({ film, btnAdd, btnRemove, getFilms, add, remove }) {
  const render = () => {
    const isInList = getFilms().some(({ id }) => id === film.id);
    btnAdd.classList.toggle('hide', isInList);
    btnRemove.classList.toggle('hide', !isInList);
  };
  const onChange = () => {
    render();
    document.dispatchEvent(new CustomEvent(LIBRARY_CHANGED));
  };

  btnAdd.addEventListener('click', () => {
    add(film);
    onChange();
  });
  btnRemove.addEventListener('click', () => {
    remove(film.id);
    onChange();
  });
  render();
}
