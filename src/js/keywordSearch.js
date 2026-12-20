import { createPagination, clearPagination } from './createPagination';
import { insertCreatedObject } from './createMainMarkup';

export const refs = {
  form: document.querySelector('.form'),
  falseresultMessage: document.querySelector('.falseresult__message'),
};

export function showResults(response) {
  insertCreatedObject(response.results);

  if (response.total_results === 0) {
    refs.falseresultMessage.classList.remove('hide');
    clearPagination();
    return;
  }
  createPagination(response);
}

export function onInputChange(e) {
  if (e.target.value === '') {
    refs.falseresultMessage.classList.add('hide');
  }
}
