import { createPagination, clearPagination, saveQueryTypeLs } from './createPagination';
import { insertCreatedObject } from './createMainMarkup';

export const refs = {
  form: document.querySelector('.form'),
  falseresultMessage: document.querySelector('.falseresult__message'),
};

export function filterResults(searchMovie) {
  insertCreatedObject(searchMovie.results);
  saveQueryTypeLs('getOneMovie');

  if (searchMovie.total_results === 0) {
    refs.falseresultMessage.classList.remove('hide');
    clearPagination();
    return;
  }
  createPagination(searchMovie);
}

export function onInputChange(e) {
  if (e.target.value === '') {
    refs.falseresultMessage.classList.add('hide');
  }
}
