import noImg from './noImg';
import { getMediaType, TV } from './mediaType';

const refsModal = {
  backdrop: document.querySelector('.backdrop-modal'),
  modal: document.querySelector('.modal-movie-cont'),
}
const imageURL = "https://image.tmdb.org/t/p/w500";

function createModalFilm(data) {
    const {
      title,
      popularity,
      original_title,
      genres,
      overview,
      poster_path,
      vote_average,
      vote_count,
      number_of_seasons,
      number_of_episodes,
    } = data;
    const isSeries = getMediaType(data) === TV;
    const genreName = genres.map(ganre => ganre.name).join(', ');

  return `
      
      <div class="modal-movie-cont__img">
      ${poster_path ? 
      `<img class="poster" src="${imageURL}${poster_path}" alt="${title}"  />` : 
      `<img class="poster" src=${noImg} alt="${title}" />`
      }
      <button class="btn-trailer hide" id="btn-trailer" type="button"></button>
      </div>

      <div class="modal-movie-cont__data">

        <div class="modal-movie-cont__about">
          <h2 class="modal-movie__title">${title ?? ''}</h2>
          <table class="modal-movie-table">
          <tbody>
            <tr>
              <td class="modal-movie-table__item-name">Рейтинг / голоси</td>
              <td class="modal-movie-table__item-value">
                <span class="vote">${vote_average.toFixed(1) ?? ''}</span> / 
                <span class="votes">${vote_count ?? ''}</span>
              </td>
            </tr>
            <tr>
              <td class="modal-movie-table__item-name">Популярність</td>
              <td class="modal-movie-table__item-value">${popularity.toFixed(1) ?? ''}</td>
            </tr>
            <tr>
              <td class="modal-movie-table__item-name">Оригінальна назва</td>
              <td class="modal-movie-table__item-value">${original_title ?? ''}</td>
            </tr>
            <tr>
              <td class="modal-movie-table__item-name">Жанр</td>
              <td class="modal-movie-table__item-value">${genreName ?? ''}</td>
            </tr>
            ${isSeries ? `<tr>
              <td class="modal-movie-table__item-name">Сезони / серії</td>
              <td class="modal-movie-table__item-value">${number_of_seasons ?? '?'} / ${number_of_episodes ?? '?'}</td>
            </tr>` : ''}
          </tbody>
          </table>

          <h3 class="modal-movie-about">${isSeries ? 'Про серіал' : 'Про фільм'}</h3>
          <p class="modal-movie-descr-movie">${overview ?? ''}</p>
        </div>
      
        <ul class="modal-movie__btn-list">
            <li>
                <button class="btn-watched" id='btn-w' type="button">Додати до переглянутих</button>
            </li>
            <li>
                <button class="btn-watched hide" id='btn-rw' type="button">Прибрати з переглянутих</button>
            </li>
            <li>
                <button class="btn-queue" id='btn-q'  type="button">Додати до черги</button>
            </li>
            <li>
                <button class="btn-queue hide" id='btn-rq' type="button">Прибрати з черги</button>
            </li>
        </ul>
        <label class="my-rating">Ваша оцінка
          <select id="my-rating">
            <option value="">Без оцінки</option>
          </select>
        </label>
        ${isSeries ? `<div class="episodes-box" id="episodes-box">
          <button class="btn-recommend" type="button">Сезони й серії</button>
          <p></p>
        </div>` : ''}
        <button class="btn-recommend" id="btn-recommend" type="button">Порадити групі</button>

    </div>`;
};

export default function createdCardFilm(data) {
  
    const dataFilm = createModalFilm(data);
      refsModal.modal.innerHTML = dataFilm;
    
}
export { refsModal, imageURL, noImg}