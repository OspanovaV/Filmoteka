const backdrop = document.querySelector('.backdrop-modal');
let closeWatcher = null;

document.querySelector('.gallery').addEventListener('click', openCardFilm);
document.querySelector('[data-modal-close]').addEventListener('click', closeCardFilm);
backdrop.addEventListener('click', ({ target }) => {
  if (target === backdrop) closeCardFilm();
});

function openCardFilm(e) {
  e.preventDefault();
  const { classList } = e.target;
  if (classList.contains('info-title') || classList.contains('poster')) showCard();
}

export function showCard() {
  backdrop.classList.remove('hide');
  backdrop.classList.add('is-open');
  document.body.style.overflow = 'hidden';
  document.addEventListener('keydown', closeByEscape);

  // Кнопка «Назад» на Android має закривати картку, а не весь застосунок
  if ('CloseWatcher' in window) {
    closeWatcher?.destroy();
    closeWatcher = new CloseWatcher();
    closeWatcher.onclose = closeCardFilm;
  }
}

function closeByEscape({ code }) {
  if (code === 'Escape') closeCardFilm();
}

function closeCardFilm() {
  backdrop.classList.remove('is-open');
  document.body.style.overflow = 'visible';
  document.removeEventListener('keydown', closeByEscape);
  closeWatcher?.destroy();
  closeWatcher = null;
}
