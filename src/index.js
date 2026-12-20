import debounce from 'lodash.debounce';

import theMovieDbApi from './js/fetchMovies';
import { insertCreatedObject } from './js/createMainMarkup';
import spinner from './js/preLoader';
import notifyError from './js/notifyError';
import { saveGenre } from './js/genre';
import { onCardFilmClick } from './js/movieInfo';
import translateSavedFilms from './js/library/translateSavedFilms';
import './js/etcGenre';
import './js/openCardFilm';
import './js/modalFooter';
import { refs, filterResults, onInputChange } from './js/keywordSearch';
import {
  createPagination,
  getCurrentPageLs,
  saveCurrentPageLs,
  saveQueryTypeLs,
} from './js/createPagination';
import { TV, getSelectedMediaType, saveSelectedMediaType } from './js/mediaType';

const DEBOUNCE_DELAY = 300;

const movieDbApi = new theMovieDbApi();
const searchInput = refs.form.elements.search;
const tabsEl = document.querySelector('.media-tabs');

async function movies() {
  spinner.startSpinner();
  try {
    const response = await movieDbApi.fetchMovies();
    saveGenre(await movieDbApi.fetchGenres());

    insertCreatedObject(response.results);
    createPagination(response);
  } catch (error) {
    notifyError(error);
  } finally {
    spinner.removeSpinner();
  }
}

async function search(query) {
  refs.falseresultMessage.classList.add('hide');
  spinner.startSpinner();
  try {
    movieDbApi.setPage(1);
    movieDbApi.setQuery(query);
    filterResults(await movieDbApi.fetchMovieName());
  } catch (error) {
    notifyError(error);
  } finally {
    spinner.removeSpinner();
  }
}

function selectMediaType(type) {
  movieDbApi.setType(type);
  saveSelectedMediaType(type);
  searchInput.placeholder = type === TV ? 'Пошук серіалів' : 'Пошук фільмів';
  tabsEl.querySelectorAll('button').forEach(button => {
    button.setAttribute('aria-pressed', button.dataset.type === type);
  });
}

function showPopular(page) {
  movieDbApi.setPage(page);
  saveCurrentPageLs(page);
  saveQueryTypeLs('getMovies');
  movies();
}

function onTabsClick({ target }) {
  const { type } = target.dataset;
  if (!type || type === movieDbApi.type) return;

  selectMediaType(type);
  refs.falseresultMessage.classList.add('hide');
  const query = searchInput.value.trim();
  if (query) search(query);
  else showPopular(1);
}

function onFormSubmit(e) {
  e.preventDefault();
  const query = searchInput.value.trim();
  if (query) search(query);
}

selectMediaType(getSelectedMediaType());
showPopular(getCurrentPageLs());
translateSavedFilms();

tabsEl.addEventListener('click', onTabsClick);
refs.form.addEventListener('submit', onFormSubmit);
refs.form.addEventListener('input', debounce(onInputChange, DEBOUNCE_DELAY));
document.querySelector('.gallery').addEventListener('click', onCardFilmClick);

export { movies, movieDbApi };
