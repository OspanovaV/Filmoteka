import { MOVIE, TV } from './mediaType';

const BASE_URL = 'https://api.themoviedb.org/3/';
const KEY = '9d0cbfdf54c935b25322d86e1e3b7dd0';
const LANGUAGE = 'uk-UA';
const FALLBACK_LANGUAGE = 'en-US';

// У серіалів TMDB називає ці поля інакше, ніж у фільмів
function normalize(item, type) {
  return {
    ...item,
    media_type: type,
    title: item.title ?? item.name,
    original_title: item.original_title ?? item.original_name,
    release_date: item.release_date ?? item.first_air_date,
  };
}

// Зберігаємо лише потрібне: місце в браузері обмежене, а в серіалів даних багато
function pickDetails(film) {
  return {
    id: film.id,
    media_type: film.media_type,
    title: film.title,
    original_title: film.original_title,
    original_language: film.original_language,
    release_date: film.release_date,
    genres: film.genres,
    overview: film.overview,
    poster_path: film.poster_path,
    popularity: film.popularity,
    vote_average: film.vote_average,
    vote_count: film.vote_count,
    number_of_seasons: film.number_of_seasons,
    number_of_episodes: film.number_of_episodes,
    savedLanguage: LANGUAGE,
  };
}

// Без перекладу TMDB повертає назву мовою оригіналу, наприклад гінді
function hasUnreadableTitle({ title, original_title, original_language }) {
  return title === original_title && !['uk', 'en'].includes(original_language);
}

function fillFromEnglish(film, english) {
  if (!english) return film;
  return {
    ...film,
    title: (hasUnreadableTitle(film) && english.title) || film.title,
    overview: film.overview || english.overview,
  };
}

// Український трейлер, потім український тизер, і лише тоді англійські
const TRAILER_PRIORITY = ['uk Trailer', 'uk Teaser', 'en Trailer', 'en Teaser'];

function pickTrailer(videos) {
  const rank = video => TRAILER_PRIORITY.indexOf(`${video.iso_639_1} ${video.type}`);
  return videos
    .filter(video => video.site === 'YouTube' && rank(video) !== -1)
    .sort(
      (a, b) =>
        rank(a) - rank(b) ||
        b.official - a.official ||
        b.published_at.localeCompare(a.published_at)
    )[0];
}

export default class theMovieDbApi {
  constructor() {
    this.page = 1;
    this.query = '';
    this.type = MOVIE;
  }

  async request(path, params = {}) {
    const searchParams = new URLSearchParams({ api_key: KEY, language: LANGUAGE, ...params });
    const response = await fetch(`${BASE_URL}${path}?${searchParams}`);
    if (!response.ok) {
      throw new Error(`TMDB: ${path} — HTTP ${response.status}`);
    }
    return response.json();
  }

  async requestEnglish(path, params) {
    try {
      return await this.request(path, { ...params, language: FALLBACK_LANGUAGE });
    } catch (error) {
      // Англійський текст лише доповнює український, тож без нього можна обійтися
      console.error(error);
      return null;
    }
  }

  async requestList(path, params) {
    const { type } = this;
    const data = await this.request(path, params);
    const films = data.results.map(item => normalize(item, type));
    if (!films.some(hasUnreadableTitle)) return { ...data, results: films };

    const english = await this.requestEnglish(path, params);
    const englishById = new Map(
      english?.results.map(item => [item.id, normalize(item, type)])
    );
    return {
      ...data,
      results: films.map(film => fillFromEnglish(film, englishById.get(film.id))),
    };
  }

  fetchMovies() {
    return this.requestList(`trending/${this.type}/day`, { page: this.page });
  }

  async fetchGenres() {
    const lists = await Promise.all(
      [MOVIE, TV].map(type => this.request(`genre/${type}/list`))
    );
    const byId = new Map(lists.flatMap(({ genres }) => genres).map(genre => [genre.id, genre]));
    return [...byId.values()];
  }

  async fetchOneMovie(id, type) {
    const path = `${type}/${id}`;
    const film = normalize(await this.request(path), type);
    if (film.overview && !hasUnreadableTitle(film)) return pickDetails(film);

    const english = await this.requestEnglish(path);
    return pickDetails(fillFromEnglish(film, english && normalize(english, type)));
  }

  async fetchTrailer({ id, media_type }) {
    const { results } = await this.request(`${media_type ?? MOVIE}/${id}/videos`, {
      include_video_language: 'uk,en',
    });
    return pickTrailer(results);
  }

  fetchMovieName() {
    return this.requestList(`search/${this.type}`, {
      include_adult: false,
      query: this.query,
      page: this.page,
    });
  }

  setQuery(query) {
    this.query = query;
  }

  setPage(newPage) {
    this.page = newPage;
  }

  setType(type) {
    this.type = type;
  }
}

export { LANGUAGE };
