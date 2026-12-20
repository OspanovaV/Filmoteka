import { smartGenre } from '../createMainMarkup'
import noImg from '../noImg'
import { getMediaType, TV } from '../mediaType'
import { findByTitle, getEmptyMessage } from './librarySearch'


const libraryGallery = document.querySelector('.gallery')

const imageURL = "https://image.tmdb.org/t/p/w500";


function createOneObject(film){
  const { title, genres, poster_path, release_date, id , vote_average} = film;
  const arrayGenreInCard = genres.map(ganre => ganre.name);
  const genreInString = arrayGenreInCard.join(", ");
  const genreInCard = smartGenre(arrayGenreInCard, genreInString);


return `
<li class="film-card" id="${id}" data-type="${getMediaType(film)}">
  <a href=''>
  <div class="poster__thumb">
      ${getMediaType(film) === TV ? '<span class="poster__badge">Серіал</span>' : ''}
      ${poster_path ? 
      `<img class="poster" src="${imageURL}${poster_path}" alt="${title}"  />` : 
      `<img class="poster" src=${noImg} alt="${title}" />`
      }
    </div>
    <p class="info-title">${title ?? ''}</p>
    <div class="info-title info-item">
      <p class="film__genre">${genreInCard ? genreInCard : ''}</p>
        <button class="btn__etc ${arrayGenreInCard.length <= 3 ? 'hide' : ''}" type="button" data-all_ganre="${genreInString}">...</button>
      
      <p class="date">${release_date?.slice(0,4) ?? ''}
      </p>
      <div>
      <p class="rating">${vote_average.toFixed(1)}</p>
      </div>
    </div>
  </a>
</li>
`};


function generateMarkup (arrayImages){

return arrayImages.reduce((acc,film)=>acc + createOneObject(film)," ");
};

export function insertCreatedObject (arrayImages) {
  const found = findByTitle(arrayImages, document.querySelector('.library-search').value);
  libraryGallery.innerHTML = generateMarkup(found);

  const messageEl = document.querySelector('.library-message');
  messageEl.textContent = getEmptyMessage(arrayImages, found);
  messageEl.classList.toggle('hide', !messageEl.textContent);
};

export { libraryGallery }
