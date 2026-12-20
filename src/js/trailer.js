import theMovieDbApi from './fetchMovies';

const movieDbApi = new theMovieDbApi();

// Кнопка з'являється, лише якщо трейлер знайшовся
export default async function setupTrailerButton(film, button) {
  try {
    const trailer = await movieDbApi.fetchTrailer(film);
    if (!trailer) return;

    button.textContent = trailer.iso_639_1 === 'uk' ? '▶ Трейлер' : '▶ Трейлер (англ.)';
    button.addEventListener('click', () => openPlayer(trailer.key, film.title));
    button.classList.remove('hide');
  } catch (error) {
    // Без трейлера вікно фільму лишається корисним, тож не турбуємо повідомленням
    console.error(error);
  }
}

function openPlayer(key, title) {
  const videoId = encodeURIComponent(key);
  const dialog = document.createElement('dialog');
  dialog.className = 'trailer';
  dialog.innerHTML = `
    <div class="trailer__bar">
      <a class="trailer__link" href="https://www.youtube.com/watch?v=${videoId}" target="_blank" rel="noopener">Відкрити на YouTube</a>
      <button class="trailer__close" type="button" autofocus>Закрити</button>
    </div>
    <iframe class="trailer__video" src="https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&hl=uk"
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen
      referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  dialog.setAttribute('aria-label', `Трейлер: ${title}`);
  dialog.querySelector('iframe').title = `Трейлер: ${title}`;

  dialog.addEventListener('click', ({ target }) => {
    if (target === dialog || target.closest('.trailer__close')) dialog.close();
  });
  // Esc має закрити лише трейлер, а не вікно фільму під ним
  dialog.addEventListener('keydown', e => {
    if (e.key === 'Escape') e.stopPropagation();
  });
  dialog.addEventListener('close', () => dialog.remove());

  document.body.append(dialog);
  dialog.showModal();
}
