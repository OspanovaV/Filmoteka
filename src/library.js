import './js/modalFooter';
import './js/openCardFilm';
import './js/etcGenre';
import { onCardFilmClick, LIBRARY_CHANGED } from './js/movieInfo';
import { refs, onWatchedBtnClick } from './js/library/renderWatchedData';
import onQueueBtnClick from './js/library/renderQueueData';

refs.btnWatchedHeaderEl.addEventListener('click', onWatchedBtnClick);
refs.btnQueueHeaderEl.addEventListener('click', onQueueBtnClick);
document.querySelector('.gallery').addEventListener('click', onCardFilmClick);
document.addEventListener(LIBRARY_CHANGED, renderActiveList);

onWatchedBtnClick();

function renderActiveList() {
  if (refs.btnQueueHeaderEl.classList.contains('is-active')) {
    onQueueBtnClick();
  } else {
    onWatchedBtnClick();
  }
}
