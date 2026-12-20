import { smartGenre } from '../createMainMarkup'
import noImg from '../noImg'
import { getMediaType, TV } from '../mediaType'
import { findByTitle, getEmptyMessage } from './librarySearch'
import { getRating } from './store'


const libraryGallery = document.querySelector('.gallery')

const imageURL = "https://image.tmdb.org/t/p/w500";


// У групах картки містять дані від інших людей, і вони не мають стати розміткою
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
}

function createOneObject(film){
  const title = escapeHtml(film.title);
  const poster_path = escapeHtml(film.poster_path);
  const id = escapeHtml(film.id);
  const year = escapeHtml(film.release_date?.slice(0,4));
  const arrayGenreInCard = film.genres.map(ganre => escapeHtml(ganre.name));
  const myRating = getRating(film);
  const genreInString = arrayGenreInCard.join(", ");
  const genreInCard = smartGenre(arrayGenreInCard, genreInString);


return `
<li class="film-card" id="${id}" data-type="${escapeHtml(getMediaType(film))}">
  <a href=''>
  <div class="poster__thumb">
      ${getMediaType(film) === TV ? '<span class="poster__badge">Серіал</span>' : ''}
      ${myRating ? `<span class="poster__badge poster__badge--mine">Ваша оцінка: ${myRating}</span>` : ''}
      ${poster_path ? 
      `<img class="poster" src="${imageURL}${poster_path}" alt="${title}"  />` : 
      `<img class="poster" src=${noImg} alt="${title}" />`
      }
    </div>
    <p class="info-title">${title}</p>
    <div class="info-title info-item">
      <p class="film__genre">${genreInCard ? genreInCard : ''}</p>
        <button class="btn__etc ${arrayGenreInCard.length <= 3 ? 'hide' : ''}" type="button" data-all_ganre="${genreInString}">...</button>
      
      <p class="date">${year}
      </p>
      <div>
      <p class="rating">${Number(film.vote_average).toFixed(1)}</p>
      </div>
    </div>
  </a>
</li>
`};


function generateMarkup (arrayImages){

return arrayImages.reduce((acc,film)=>acc + createOneObject(film)," ");
};

export function insertCreatedObject (arrayImages, emptyText) {
  const found = findByTitle(arrayImages, document.querySelector('.library-search').value);
  libraryGallery.innerHTML = generateMarkup(found);

  const messageEl = document.querySelector('.library-message');
  messageEl.textContent = getEmptyMessage(arrayImages, found, emptyText);
  messageEl.classList.toggle('hide', !messageEl.textContent);
};

export { libraryGallery }
