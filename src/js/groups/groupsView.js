import notifyError from '../notifyError';
import { isSignedIn, getUserId } from '../library/store';
import { isSameFilm } from '../mediaType';
import { insertCreatedObject, libraryGallery } from '../library/insertMainMarkup';
import setPickFilms from '../library/randomPick';
import { fetchGroups, fetchGroupFilms, removeRecommendation } from './groupsApi';
import { openGroupForm } from './groupForm';

const LS_GROUP_KEY = 'selectedGroup';

const sectionEl = document.querySelector('.groups');
const listEl = sectionEl.querySelector('.groups__list');
const createEl = sectionEl.querySelector('.groups__create');
const currentEl = sectionEl.querySelector('.groups__current');

const EMPTY = { people: [], groups: [], rows: [], group: null };
let state = EMPTY;
let isVisible = false;
let lastRequest = 0;

export function hideGroups() {
  isVisible = false;
  sectionEl.classList.add('hide');
}

export async function showGroups() {
  isVisible = true;
  sectionEl.classList.remove('hide');
  lastRequest += 1;
  const request = lastRequest;

  if (!isSignedIn()) {
    state = EMPTY;
    renderGroups();
    return;
  }
  renderGroups(state === EMPTY ? 'Завантаження…' : undefined);
  try {
    const { people, groups } = await fetchGroups();
    const selectedId = localStorage.getItem(LS_GROUP_KEY);
    const group = groups.find(({ id }) => id === selectedId) ?? groups[0] ?? null;
    const rows = group ? await fetchGroupFilms(group.id) : [];
    // Відповідь на старий запит не має перекрити новішу
    if (request !== lastRequest) return;
    state = { people, groups, rows, group };
    renderGroups();
  } catch (error) {
    if (request === lastRequest) notifyError(error);
  }
}

function getMessage() {
  if (!isSignedIn()) return 'Увійдіть, щоб створювати групи й бачити рекомендації родини.';
  if (!state.group) return 'У вас ще немає груп. Створіть першу й виберіть, хто в ній буде.';
  return 'Тут ще нічого не радили. Відкрийте фільм і натисніть «Порадити групі».';
}

export function renderGroups(message = getMessage()) {
  if (!isVisible) return;
  const { groups, group, rows, people } = state;

  createEl.classList.toggle('hide', !isSignedIn());
  listEl.replaceChildren(
    ...groups.map(({ id, name }) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'groups__btn';
      button.textContent = name;
      button.setAttribute('aria-pressed', id === group.id);
      button.addEventListener('click', () => selectGroup(id));
      return button;
    })
  );

  currentEl.classList.toggle('hide', !group);
  if (group) {
    const names = people.filter(({ id }) => group.memberIds.includes(id)).map(getName);
    currentEl.querySelector('span').textContent = names.join(', ');
  }

  const films = rows.map(({ film }) => film);
  setPickFilms(films);
  insertCreatedObject(films, message);
  libraryGallery.querySelectorAll('.film-card').forEach(card => {
    const shown = { id: card.id, media_type: card.dataset.type };
    const row = rows.find(({ film }) => isSameFilm(film, shown));
    card.append(createRecommendation(row));
  });
}

function getName({ id, name }) {
  return id === getUserId() ? `${name} (ви)` : name;
}

function createRecommendation(row) {
  const author = state.people.find(({ id }) => id === row.added_by);
  const el = document.createElement('div');
  el.className = 'recommendation';

  const authorEl = document.createElement('p');
  authorEl.textContent = `Радить: ${author ? getName(author) : 'колишній учасник'}`;
  el.append(authorEl);

  if (row.note) {
    const noteEl = document.createElement('p');
    noteEl.className = 'recommendation__note';
    noteEl.textContent = row.note;
    el.append(noteEl);
  }

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'recommendation__remove';
  button.textContent = 'Прибрати з групи';
  button.addEventListener('click', () => onRemove(row, button));
  el.append(button);

  // Натискання тут не має відкривати картку фільму
  el.addEventListener('click', e => e.stopPropagation());
  return el;
}

async function onRemove(row, button) {
  const { id, name } = state.group;
  if (!confirm(`Прибрати «${row.film.title}» з групи «${name}»?`)) return;
  button.disabled = true;
  try {
    await removeRecommendation(id, row);
    await showGroups();
  } catch (error) {
    button.disabled = false;
    notifyError(error);
  }
}

function selectGroup(id) {
  if (id) localStorage.setItem(LS_GROUP_KEY, id);
  else localStorage.removeItem(LS_GROUP_KEY);
  showGroups();
}

createEl.addEventListener('click', () => {
  openGroupForm({ people: state.people, onSaved: selectGroup });
});
currentEl.querySelector('button').addEventListener('click', () => {
  openGroupForm({ people: state.people, group: state.group, onSaved: selectGroup });
});
