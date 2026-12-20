import { getFilms, QUEUED } from './store';
import { insertCreatedObject } from './insertMainMarkup';
import { refs } from './renderWatchedData';

export default function onQueueBtnClick (e) {
    refs.btnWatchedHeaderEl.classList.remove('is-active');
    refs.btnQueueHeaderEl.classList.add('is-active');
    const arrayFilms = getFilms(QUEUED);
    insertCreatedObject(arrayFilms);
}