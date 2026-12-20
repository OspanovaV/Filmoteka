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
import { createPagination, getCurrentPageLs, saveQueryTypeLs } from './js/createPagination';

const DEBOUNCE_DELAY = 300;

const movieDbApi = new theMovieDbApi();

async function movies() {
  spinner.startSpinner();
  try {
    const response = await movieDbApi.fetchMovies();
    saveGenre(await movieDbApi.fetchGenres());

    insertCreatedObject(response.results);
    if (response.total_pages > 1) createPagination(response);
  } catch (error) {
    notifyError(error);
  } finally {
    spinner.removeSpinner();
  }
}

movieDbApi.setPage(getCurrentPageLs());
saveQueryTypeLs('getMovies');
movies();
translateSavedFilms();

refs.form.addEventListener('submit', onFormSubmit);
refs.form.addEventListener('input', debounce(onInputChange, DEBOUNCE_DELAY));
document.querySelector('.gallery').addEventListener('click', onCardFilmClick);

async function onFormSubmit(e) {
  e.preventDefault();
  const searchName = e.currentTarget.elements.search.value.trim();
  if (!searchName) return;

  refs.falseresultMessage.classList.add('hide');
  try {
    movieDbApi.setPage(1);
    movieDbApi.setQuery(searchName);
    filterResults(await movieDbApi.fetchMovieName());
  } catch (error) {
    notifyError(error);
  }
}

export { movies, movieDbApi };
