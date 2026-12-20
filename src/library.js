import './js/modalFooter';
import './js/openCardFilm';
import './js/etcGenre';
import './js/account/account';
import { onCardFilmClick } from './js/movieInfo';
import { WATCHED, QUEUED, LIBRARY_CHANGED, getFilms } from './js/library/store';
import { insertCreatedObject } from './js/library/insertMainMarkup';
import setPickFilms from './js/library/randomPick';
import setupSearchClear from './js/searchClear';
import translateSavedFilms from './js/library/translateSavedFilms';
import { showGroups, hideGroups, renderGroups } from './js/groups/groupsView';

const GROUPS = 'groups';

const tabsEl = document.querySelector('.header__btns');
let activeTab = WATCHED;

function renderList() {
  insertCreatedObject(getFilms(activeTab));
}

function refresh() {
  if (activeTab === GROUPS) {
    showGroups();
  } else {
    hideGroups();
    setPickFilms(activeTab === QUEUED ? getFilms(QUEUED) : []);
    renderList();
  }
}

function openTab(tab) {
  activeTab = tab;
  tabsEl.querySelectorAll('[data-tab]').forEach(el => {
    el.classList.toggle('is-active', el.dataset.tab === tab);
  });
  refresh();
}

tabsEl.addEventListener('click', ({ target }) => {
  const tabEl = target.closest('[data-tab]');
  if (tabEl) openTab(tabEl.dataset.tab);
});
document.querySelector('.gallery').addEventListener('click', onCardFilmClick);
document.addEventListener(LIBRARY_CHANGED, refresh);
document.querySelector('.library-search').addEventListener('input', () => {
  if (activeTab === GROUPS) renderGroups();
  else renderList();
});

setupSearchClear(document.querySelector('.library-search'));
openTab(WATCHED);
translateSavedFilms();
