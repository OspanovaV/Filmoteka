const LS_FILTERS_KEY = 'filters';
const FIRST_YEAR = 1930;

const formEl = document.querySelector('.filters');
const { genre: genreEl, year: yearEl } = formEl.elements;
const resetEl = formEl.querySelector('.filters__reset');

const nextYear = new Date().getFullYear() + 1;
for (let year = nextYear; year >= FIRST_YEAR; year -= 1) {
  yearEl.add(new Option(year, year));
}
yearEl.value = readSaved().year ?? '';

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(LS_FILTERS_KEY)) ?? {};
  } catch {
    return {};
  }
}

function save() {
  localStorage.setItem(LS_FILTERS_KEY, JSON.stringify(getFilters()));
  resetEl.classList.toggle('hide', !genreEl.value && !yearEl.value);
}

export function getFilters() {
  return { genre: genreEl.value, year: yearEl.value };
}

// У фільмів і серіалів різні жанри. Вибраний лишаємо, якщо він є в новому списку
export function fillGenres(genres) {
  const selected = genreEl.value || readSaved().genre;
  genreEl.length = 1;
  [...genres]
    .sort((a, b) => a.name.localeCompare(b.name, 'uk'))
    .forEach(({ id, name }) => genreEl.add(new Option(name, id)));
  genreEl.value = genres.some(({ id }) => String(id) === selected) ? selected : '';
  save();
}

export function resetFilters() {
  genreEl.value = '';
  yearEl.value = '';
  save();
}

export function onFiltersChange(callback) {
  formEl.addEventListener('submit', e => e.preventDefault());
  formEl.addEventListener('change', () => {
    save();
    callback();
  });
  resetEl.addEventListener('click', () => {
    resetFilters();
    callback();
  });
}
