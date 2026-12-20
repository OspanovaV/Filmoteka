const BASE_URL = 'https://api.themoviedb.org/3/';
const KEY = '9d0cbfdf54c935b25322d86e1e3b7dd0';

export default class theMovieDbApi {
  constructor() {
    this.page = 1;
    this.query = '';
  }

  async request(path, params = {}) {
    const searchParams = new URLSearchParams({ api_key: KEY, ...params });
    const response = await fetch(`${BASE_URL}${path}?${searchParams}`);
    if (!response.ok) {
      throw new Error(`TMDB: ${path} — HTTP ${response.status}`);
    }
    return response.json();
  }

  fetchMovies() {
    return this.request('trending/movie/day', { page: this.page });
  }

  async fetchGenres() {
    const { genres } = await this.request('genre/movie/list');
    return genres;
  }

  fetchOneMovie(id) {
    return this.request(`movie/${id}`, { language: 'en-US' });
  }

  fetchMovieName() {
    return this.request('search/movie', {
      language: 'en-US',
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
