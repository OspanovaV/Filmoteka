import oneMovies from '../movieInfo';
import { showCard } from '../openCardFilm';
import { getMediaType, isSameFilm } from '../mediaType';

const button = document.querySelector('.random-pick');
let films = [];
let lastPick = null;

// Двічі поспіль те саме не пропонуємо, якщо є з чого вибрати
function pickFilm() {
  const others = films.filter(film => !lastPick || !isSameFilm(film, lastPick));
  const choice = others.length ? others : films;
  return choice[Math.floor(Math.random() * choice.length)];
}

button.addEventListener('click', () => {
  lastPick = pickFilm();
  showCard();
  oneMovies(lastPick.id, getMediaType(lastPick));
});

// З чого вибирати на відкритій вкладці. Якщо немає з чого, кнопки не видно
export default function setPickFilms(newFilms) {
  films = newFilms;
  button.classList.toggle('hide', !films.length);
}
