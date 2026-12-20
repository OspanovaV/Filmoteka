// Апостроф на різних клавіатурах вводять різними символами
function normalize(text = '') {
  return text.trim().toLocaleLowerCase('uk').replace(/[’ʼ`‘]/g, "'");
}

export function findByTitle(films, text) {
  const query = normalize(text);
  if (!query) return films;
  return films.filter(({ title, original_title }) =>
    [title, original_title].some(name => normalize(name).includes(query))
  );
}

const EMPTY_LIST = 'Тут поки порожньо. Додайте щось із головної сторінки.';

export function getEmptyMessage(films, found, emptyText = EMPTY_LIST) {
  if (!films.length) return emptyText;
  if (!found.length) return 'У цьому списку нічого не знайдено.';
  return '';
}
