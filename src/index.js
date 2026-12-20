import debounce from 'lodash.debounce';

import theMovieDbApi from './js/fetchMovies';
import spinner from './js/preLoader';
import notifyError from './js/notifyError';
import { saveGenre } from './js/genre';
import { onCardFilmClick } from './js/movieInfo';
import translateSavedFilms from './js/library/translateSavedFilms';
import './js/account/account';
import './js/etcGenre';
import './js/openCardFilm';
import './js/modalFooter';
import { refs, showResults, onInputChange } from './js/keywordSearch';
import { getCurrentPageLs, saveCurrentPageLs, saveQueryTypeLs } from './js/createPagination';
import { TV, getSelectedMediaType, saveSelectedMediaType } from './js/mediaType';
import setupSearchClear from './js/searchClear';
import { fillGenres, getFilters, resetFilters, onFiltersChange } from './js/filters';

const DEBOUNCE_DELAY = 300;

const movieDbApi = new theMovieDbApi();
const searchInput = refs.form.elements.search;
const tabsEl = document.querySelector('.media-tabs');
let genresByType = {};
let isShowingSearch = false;
let renderSearchIcon = () => {};

async function load(request) {
  refs.falseresultMessage.classList.add('hide');
  spinner.startSpinner();
  try {
    showResults(await request());
  } catch (error) {
    notifyError(error);
  } finally {
    spinner.removeSpinner();
  }
}

function search(query) {
  resetFilters();
  movieDbApi.setFilters(getFilters());
  movieDbApi.setPage(1);
  movieDbApi.setQuery(query);
  saveQueryTypeLs('getOneMovie');
  isShowingSearch = true;
  renderSearchIcon();
  return load(() => movieDbApi.fetchMovieName());
}

// Популярне, а якщо вибрано фільтри, то популярне серед них
function showPopular(page) {
  movieDbApi.setFilters(getFilters());
  movieDbApi.setPage(page);
  saveCurrentPageLs(page);
  saveQueryTypeLs('getMovies');
  isShowingSearch = false;
  renderSearchIcon();
  return load(() => movieDbApi.fetchMovies());
}

function selectMediaType(type) {
  movieDbApi.setType(type);
  saveSelectedMediaType(type);
  searchInput.placeholder = type === TV ? 'Пошук серіалів' : 'Пошук фільмів';
  tabsEl.querySelectorAll('button').forEach(button => {
    button.setAttribute('aria-pressed', button.dataset.type === type);
  });
  if (genresByType[type]) fillGenres(genresByType[type]);
}

async function loadGenres() {
  try {
    genresByType = await movieDbApi.fetchGenresByType();
    const byId = new Map(
      Object.values(genresByType).flat().map(genre => [genre.id, genre])
    );
    saveGenre([...byId.values()]);
  } catch (error) {
    // Без жанрів сайт працює, лише підписи й фільтр можуть бути неповними
    console.error(error);
  }
}

function onTabsClick({ target }) {
  const { type } = target.dataset;
  if (!type || type === movieDbApi.type) return;

  selectMediaType(type);
  const query = searchInput.value.trim();
  if (query) search(query);
  else showPopular(1);
}

function onFormSubmit(e) {
  e.preventDefault();
  const query = searchInput.value.trim();
  if (query) search(query);
}

async function init() {
  spinner.startSpinner();
  await loadGenres();
  selectMediaType(getSelectedMediaType());
  await showPopular(getCurrentPageLs());
  translateSavedFilms();
}

tabsEl.addEventListener('click', onTabsClick);
// Поки текст ще не шукали, у полі лупа. Коли на екрані його результати, замість неї хрестик,
// який повертає популярне
const searchButton = refs.form.querySelector('.form__btn');
const isSearchShown = () =>
  isShowingSearch && Boolean(searchInput.value.trim()) && searchInput.value.trim() === movieDbApi.query;
const renderSearchClear = setupSearchClear(searchInput, {
  onClear: () => {
    if (isShowingSearch) showPopular(1);
  },
  isVisible: isSearchShown,
});
renderSearchIcon = () => {
  renderSearchClear();
  searchButton.classList.toggle('hide', isSearchShown());
};
searchInput.addEventListener('input', renderSearchIcon);
onFiltersChange(() => {
  searchInput.value = '';
  renderSearchClear();
  showPopular(1);
});
refs.form.addEventListener('submit', onFormSubmit);
refs.form.addEventListener('input', debounce(onInputChange, DEBOUNCE_DELAY));
document.querySelector('.gallery').addEventListener('click', onCardFilmClick);

init();

export { movieDbApi };
