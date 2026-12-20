import './js/modalFooter';
import './js/openCardFilm';
import './js/etcGenre';
import './js/account/account';
import { onCardFilmClick } from './js/movieInfo';
import { LIBRARY_CHANGED } from './js/library/store';
import { refs, onWatchedBtnClick } from './js/library/renderWatchedData';
import onQueueBtnClick from './js/library/renderQueueData';
import translateSavedFilms from './js/library/translateSavedFilms';

refs.btnWatchedHeaderEl.addEventListener('click', onWatchedBtnClick);
refs.btnQueueHeaderEl.addEventListener('click', onQueueBtnClick);
document.querySelector('.gallery').addEventListener('click', onCardFilmClick);
document.addEventListener(LIBRARY_CHANGED, renderActiveList);
document.querySelector('.library-search').addEventListener('input', renderActiveList);

onWatchedBtnClick();
translateSavedFilms();

function renderActiveList() {
  if (refs.btnQueueHeaderEl.classList.contains('is-active')) {
    onQueueBtnClick();
  } else {
    onWatchedBtnClick();
  }
}
