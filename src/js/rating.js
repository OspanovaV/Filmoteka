import { Notify } from 'notiflix/build/notiflix-notify-aio';

import requireSignIn from './account/requireSignIn';
import { LIBRARY_CHANGED, getRating, setRating } from './library/store';

const MAX_RATING = 10;

let renderCurrent = () => {};

export default function setupRating(film, selectEl) {
  for (let rating = MAX_RATING; rating >= 1; rating -= 1) {
    selectEl.add(new Option(rating, rating));
  }
  const render = () => {
    selectEl.value = getRating(film) ?? '';
  };

  selectEl.addEventListener('change', async () => {
    const rating = Number(selectEl.value) || null;
    if (!requireSignIn()) {
      render();
      return;
    }
    selectEl.disabled = true;
    try {
      await setRating(film, rating);
    } catch (error) {
      console.error(error);
      Notify.failure('Не вдалося зберегти оцінку. Перевірте інтернет і спробуйте ще раз.');
    } finally {
      selectEl.disabled = false;
      render();
    }
  });

  renderCurrent = render;
  render();
}

// Оцінки могли завантажитися з бази, коли картку вже відкрито
document.addEventListener(LIBRARY_CHANGED, () => renderCurrent());
