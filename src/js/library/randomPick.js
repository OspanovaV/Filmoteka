import oneMovies from '../movieInfo';
import { showCard } from '../openCardFilm';
import { getMediaType, isSameFilm } from '../mediaType';
import { QUEUED, getFilms } from './store';

const button = document.querySelector('.random-pick');
let lastPick = null;

// Двічі поспіль те саме не пропонуємо, якщо є з чого вибрати
function pickFilm() {
  const films = getFilms(QUEUED);
  const others = films.filter(film => !lastPick || !isSameFilm(film, lastPick));
  const choice = others.length ? others : films;
  return choice[Math.floor(Math.random() * choice.length)];
}

button.addEventListener('click', () => {
  lastPick = pickFilm();
  showCard();
  oneMovies(lastPick.id, getMediaType(lastPick));
});

export default function toggleRandomPick(isQueueOpen) {
  button.classList.toggle('hide', !isQueueOpen || !getFilms(QUEUED).length);
}
