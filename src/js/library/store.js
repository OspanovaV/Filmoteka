import { supabase, run, fetchAll } from '../account/supabase';
import { getMediaType, isSameFilm } from '../mediaType';

export const WATCHED = 'watched';
export const QUEUED = 'queued';
export const LIBRARY_CHANGED = 'library:changed';

const LS_KEYS = { [WATCHED]: 'filmsWatched', [QUEUED]: 'filmsQueue' };
const LS_RATINGS_KEY = 'filmsRatings';
const LS_USER_KEY = 'libraryUser';
const CONFLICT = 'user_id,media_type,tmdb_id';

// Без входу списки живуть лише в браузері. Після входу головна копія в базі,
// а в браузері лежить окрема копія для кожної людини, щоб списки не змішувалися.
let userId = localStorage.getItem(LS_USER_KEY);
let revision = 0;

function keyFor(list, owner) {
  return owner ? `${LS_KEYS[list]}:${owner}` : LS_KEYS[list];
}

function read(list, owner) {
  try {
    return JSON.parse(localStorage.getItem(keyFor(list, owner))) ?? [];
  } catch (error) {
    console.error(error);
    return [];
  }
}

function write(list, films, owner) {
  localStorage.setItem(keyFor(list, owner), JSON.stringify(films));
}

export function notifyChanged() {
  document.dispatchEvent(new CustomEvent(LIBRARY_CHANGED));
}

export function getUserId() {
  return userId;
}

export function isSignedIn() {
  return Boolean(userId);
}

export function getFilms(list) {
  return read(list, userId);
}

export function replaceFilms(list, films) {
  write(list, films, userId);
}

function toRow(film, owner) {
  return { user_id: owner, media_type: getMediaType(film), tmdb_id: film.id, film };
}

export async function setInList(list, film, isInList) {
  const owner = userId;
  if (owner) {
    await run(
      supabase
        .from('user_films')
        .upsert({ ...toRow(film, owner), [list]: isInList }, { onConflict: CONFLICT })
    );
  }
  revision += 1;
  const others = read(list, owner).filter(saved => !isSameFilm(saved, film));
  write(list, isInList ? [...others, film] : others, owner);
  notifyChanged();
}

// Оцінки є лише в тих, хто увійшов. Вони не залежать від того, чи фільм у списках
function readRatings() {
  try {
    return JSON.parse(localStorage.getItem(`${LS_RATINGS_KEY}:${userId}`)) ?? {};
  } catch (error) {
    console.error(error);
    return {};
  }
}

function writeRatings(ratings, owner) {
  localStorage.setItem(`${LS_RATINGS_KEY}:${owner}`, JSON.stringify(ratings));
}

function ratingKey(type, id) {
  return `${type}:${id}`;
}

export function getRating(film) {
  return readRatings()[ratingKey(getMediaType(film), film.id)] ?? null;
}

// rating = null прибирає оцінку
export async function setRating(film, rating) {
  const owner = userId;
  await run(
    supabase
      .from('user_films')
      .upsert({ ...toRow(film, owner), rating }, { onConflict: CONFLICT })
  );
  if (owner !== userId) return;
  revision += 1;
  const { [ratingKey(getMediaType(film), film.id)]: previous, ...ratings } = readRatings();
  if (rating) ratings[ratingKey(getMediaType(film), film.id)] = rating;
  writeRatings(ratings, owner);
  notifyChanged();
}

function fetchRows(owner) {
  return fetchAll(() =>
    supabase
      .from('user_films')
      .select('film,media_type,tmdb_id,watched,queued,rating')
      .eq('user_id', owner)
      .order('created_at')
      .order('tmdb_id')
      .order('media_type')
  );
}

export async function pullLibrary() {
  const owner = userId;
  if (!owner) return;

  const startedAt = revision;
  const rows = await fetchRows(owner);
  if (owner !== userId) return;
  // Поки дані завантажувалися, список змінили: отримана копія вже застаріла
  if (startedAt !== revision) return pullLibrary();

  [WATCHED, QUEUED].forEach(list => {
    write(list, rows.filter(row => row[list]).map(row => row.film), owner);
  });
  const rated = rows.filter(row => row.rating);
  writeRatings(
    Object.fromEntries(rated.map(row => [ratingKey(row.media_type, row.tmdb_id), row.rating])),
    owner
  );
  notifyChanged();
}

export function switchUser(id) {
  if (id === userId) return;
  userId = id;
  if (id) localStorage.setItem(LS_USER_KEY, id);
  else localStorage.removeItem(LS_USER_KEY);
  notifyChanged();
}

// Після виходу на спільному пристрої не лишаємо чужих списків
export function forgetUser(id) {
  [WATCHED, QUEUED].forEach(list => localStorage.removeItem(keyFor(list, id)));
  localStorage.removeItem(`${LS_RATINGS_KEY}:${id}`);
}

function getDeviceFilms() {
  const films = [];
  [...read(WATCHED, null), ...read(QUEUED, null)].forEach(film => {
    if (!films.some(added => isSameFilm(added, film))) films.push(film);
  });
  return films;
}

export function countDeviceFilms() {
  return getDeviceFilms().length;
}

// Переносить збережене до входу, нічого не прибираючи з уже наявного в базі
export async function importDeviceFilms() {
  const owner = userId;
  await pullLibrary();
  const has = (list, film) =>
    [...read(list, owner), ...read(list, null)].some(saved => isSameFilm(saved, film));

  const rows = getDeviceFilms().map(film => ({
    ...toRow(film, owner),
    [WATCHED]: has(WATCHED, film),
    [QUEUED]: has(QUEUED, film),
  }));
  if (rows.length) {
    await run(supabase.from('user_films').upsert(rows, { onConflict: CONFLICT }));
  }
  revision += 1;
  forgetUser(null);
  await pullLibrary();
}
