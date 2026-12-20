const BASE_URL = 'https://api.themoviedb.org/3/';
const KEY = '9d0cbfdf54c935b25322d86e1e3b7dd0';
const LANGUAGE = 'uk-UA';
const FALLBACK_LANGUAGE = 'en-US';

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

export default class theMovieDbApi {
  constructor() {
    this.page = 1;
    this.query = '';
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
    const data = await this.request(path, params);
    if (!data.results.some(hasUnreadableTitle)) return data;

    const english = await this.requestEnglish(path, params);
    const englishById = new Map(english?.results.map(film => [film.id, film]));
    return {
      ...data,
      results: data.results.map(film => fillFromEnglish(film, englishById.get(film.id))),
    };
  }

  fetchMovies() {
    return this.requestList('trending/movie/day', { page: this.page });
  }

  async fetchGenres() {
    const { genres } = await this.request('genre/movie/list');
    return genres;
  }

  async fetchOneMovie(id) {
    const path = `movie/${id}`;
    const film = await this.request(path);
    const isComplete = film.overview && !hasUnreadableTitle(film);
    const result = isComplete ? film : fillFromEnglish(film, await this.requestEnglish(path));
    return { ...result, savedLanguage: LANGUAGE };
  }

  fetchMovieName() {
    return this.requestList('search/movie', {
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
}

export { LANGUAGE };
