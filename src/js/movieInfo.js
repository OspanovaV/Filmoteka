import { Notify } from 'notiflix/build/notiflix-notify-aio';

import theMovieDbApi from './fetchMovies';
import createdCardFilm, { refsModal } from './markUpModal';
import spinner from './preLoader';
import notifyError from './notifyError';
import { isSameFilm, getMediaType, TV } from './mediaType';
import setupTrailerButton from './trailer';
import setupRating from './rating';
import setupRecommendButton from './groups/recommend';
import setupEpisodes from './episodes/episodes';
import { WATCHED, QUEUED, getFilms, setInList } from './library/store';
import findFilmByIdLs from './library/findFilmByIdLs';

const movieDbApi = new theMovieDbApi();

export function onCardFilmClick(e) {
  const card = e.target.closest('.film-card');
  if (!card) return;
  oneMovies(card.id, card.dataset.type);
}

export default async function oneMovies(id, type) {
  spinner.startSpinner();
  try {
    const film = findFilmByIdLs(id, type) ?? (await movieDbApi.fetchOneMovie(id, type));
    createdCardFilm(film);
    setupTrailerButton(film, document.getElementById('btn-trailer'));
    setupRating(film, document.getElementById('my-rating'));
    setupRecommendButton(film, document.getElementById('btn-recommend'));
    if (getMediaType(film) === TV) setupEpisodes(film, document.getElementById('episodes-box'));

    setupListButtons({
      film,
      list: WATCHED,
      btnAdd: document.getElementById('btn-w'),
      btnRemove: document.getElementById('btn-rw'),
    });
    setupListButtons({
      film,
      list: QUEUED,
      btnAdd: document.getElementById('btn-q'),
      btnRemove: document.getElementById('btn-rq'),
    });
  } catch (error) {
    // Інакше у вікні лишився б попередньо відкритий фільм
    refsModal.modal.innerHTML = '';
    notifyError(error);
  } finally {
    spinner.removeSpinner();
  }
}

function setupListButtons({ film, list, btnAdd, btnRemove }) {
  const render = () => {
    const isInList = getFilms(list).some(saved => isSameFilm(saved, film));
    btnAdd.classList.toggle('hide', isInList);
    btnRemove.classList.toggle('hide', !isInList);
  };
  const onClick = async ({ currentTarget: button }) => {
    button.disabled = true;
    try {
      await setInList(list, film, button === btnAdd);
    } catch (error) {
      console.error(error);
      Notify.failure('Не вдалося зберегти. Перевірте інтернет і спробуйте ще раз.');
    } finally {
      button.disabled = false;
      render();
    }
  };

  btnAdd.addEventListener('click', onClick);
  btnRemove.addEventListener('click', onClick);
  render();
}
