import setupDialog from '../dialog';
import notifyError from '../notifyError';
import requireSignIn from '../account/requireSignIn';
import { isSignedIn } from '../library/store';
import Tracker, { isUpcoming } from './tracker';

const dialogEl = document.querySelector('.episodes');
const listEl = dialogEl.querySelector('.episodes__list');
const progressEl = dialogEl.querySelector('.episodes__progress');
const dialog = setupDialog(dialogEl);

// Блок у картці серіалу: кнопка й підказка, де зупинилися
export default async function setupEpisodes(film, boxEl) {
  const tracker = new Tracker(film.id);
  const button = boxEl.querySelector('button');
  const hintEl = boxEl.querySelector('p');
  const showProgress = async () => {
    const text = await tracker.getProgress();
    hintEl.textContent = text;
    progressEl.textContent = text;
  };

  button.addEventListener('click', async () => {
    if (!requireSignIn()) return;
    button.disabled = true;
    try {
      await tracker.loadSeasons();
      await showProgress();
      dialogEl.querySelector('.dialog__title').textContent = film.title;
      listEl.replaceChildren(
        ...tracker.seasons.map(season => createSeason(tracker, season, showProgress))
      );
      dialog.open();
      listEl.scrollTop = 0;
    } catch (error) {
      notifyError(error);
    } finally {
      button.disabled = false;
    }
  });

  if (!isSignedIn()) return;
  try {
    await showProgress();
  } catch (error) {
    // Картка корисна й без підказки
    console.error(error);
  }
}

function createElement(tag, className, text = '') {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  return el;
}

function createSeason(tracker, { season_number: season, name, episode_count }, onChange) {
  const el = createElement('details', 'season');
  const summaryEl = createElement('summary', 'season__summary');
  const countEl = createElement('span', 'season__count');
  summaryEl.append(createElement('span', '', name), countEl);

  const bodyEl = createElement('div', 'season__body', 'Завантаження…');
  el.append(summaryEl, bodyEl);

  const renderCount = () => {
    const count = tracker.countWatched(season);
    countEl.textContent = `${count} з ${episode_count}`;
    countEl.classList.toggle('season__count--done', count >= episode_count);
  };
  // Зберігає зміну й оновлює лічильники. Помилку покаже саме вікно
  const save = (control, action, render) =>
    dialog
      .run(control, async () => {
        await action();
        renderCount();
        await onChange();
      })
      .finally(render);

  const renderBody = async () => {
    const episodes = await tracker.loadEpisodes(season);
    const available = await tracker.getAvailable(season);
    const allButton = createElement('button', 'dialog__link');
    allButton.type = 'button';
    const rows = episodes.map(episode => createEpisode(episode));

    const render = () => {
      rows.forEach(({ input, number }) => {
        input.checked = tracker.isWatched(season, number);
      });
      const hasUnwatched = available.some(number => !tracker.isWatched(season, number));
      allButton.textContent = hasUnwatched ? 'Відмітити весь сезон' : 'Зняти всі позначки';
      allButton.dataset.mark = hasUnwatched;
    };

    rows.forEach(({ input, number }) => {
      input.addEventListener('change', () => {
        const action = input.checked
          ? () => tracker.mark(season, [number])
          : () => tracker.unmark(season, number);
        save(input, action, render);
      });
    });
    allButton.addEventListener('click', () => {
      const action =
        allButton.dataset.mark === 'true'
          ? () => tracker.mark(season, available)
          : () => tracker.unmarkSeason(season);
      save(allButton, action, render);
    });

    render();
    allButton.classList.toggle('hide', !available.length);
    if (episodes.length) bodyEl.replaceChildren(allButton, ...rows.map(row => row.label));
    else bodyEl.textContent = 'Серій ще немає.';
  };

  el.addEventListener('toggle', async () => {
    if (!el.open || bodyEl.childElementCount) return;
    bodyEl.textContent = 'Завантаження…';
    try {
      await renderBody();
    } catch (error) {
      console.error(error);
      bodyEl.textContent = 'Не вдалося завантажити. Закрийте сезон і відкрийте ще раз.';
    }
  });

  renderCount();
  return el;
}

function createEpisode(episode) {
  const { episode_number: number, name, air_date } = episode;
  const label = createElement('label', 'season__episode');
  const input = document.createElement('input');
  input.type = 'checkbox';

  let text = `${number}. ${name}`;
  if (isUpcoming(episode)) {
    const date = new Date(`${air_date}T00:00`).toLocaleDateString('uk');
    text += ` (вийде ${date})`;
    input.disabled = true;
  }
  label.append(input, createElement('span', '', text));
  return { label, input, number };
}
