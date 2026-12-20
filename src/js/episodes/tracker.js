import theMovieDbApi from '../fetchMovies';
import { supabase, run, fetchAll } from '../account/supabase';
import { getUserId } from '../library/store';

const api = new theMovieDbApi();

function getToday() {
  // Шведський формат дати збігається з форматом TMDB: 2026-12-20
  return new Date().toLocaleDateString('sv');
}

export function isUpcoming({ air_date }) {
  return Boolean(air_date) && air_date > getToday();
}

function isAired(episode) {
  return Boolean(episode.air_date) && !isUpcoming(episode);
}

// Що з одного серіалу вже переглянуто. Номери серій беремо з TMDB, а не рахуємо
// від одиниці: у деяких серіалів нумерація наскрізна, і другий сезон починається з 62-ї
export default class Tracker {
  constructor(id) {
    this.id = id;
    this.seasons = [];
    this.watched = new Map();
    this.episodes = new Map();
  }

  // Повторний виклик після вдалого нічого не завантажує
  async loadWatched() {
    if (this.isLoaded) return;
    const rows = await fetchAll(() =>
      supabase
        .from('watched_episodes')
        .select('season,episode')
        .eq('tmdb_id', this.id)
        .order('season')
        .order('episode')
    );
    this.watched.clear();
    rows.forEach(({ season, episode }) => this.remember(season, [episode]));
    this.isLoaded = true;
  }

  async loadSeasons() {
    if (!this.seasons.length) this.seasons = await api.fetchSeasons(this.id);
  }

  async loadEpisodes(season) {
    if (!this.episodes.has(season)) {
      this.episodes.set(season, await api.fetchEpisodes(this.id, season));
    }
    return this.episodes.get(season);
  }

  remember(season, numbers) {
    const set = this.watched.get(season) ?? new Set();
    numbers.forEach(number => set.add(number));
    this.watched.set(season, set);
  }

  isWatched(season, number) {
    return this.watched.get(season)?.has(number) ?? false;
  }

  countWatched(season) {
    return this.watched.get(season)?.size ?? 0;
  }

  async mark(season, numbers) {
    if (!numbers.length) return;
    const rows = numbers.map(episode => ({
      user_id: getUserId(),
      tmdb_id: this.id,
      season,
      episode,
    }));
    await run(
      supabase
        .from('watched_episodes')
        .upsert(rows, { onConflict: 'user_id,tmdb_id,season,episode', ignoreDuplicates: true })
    );
    this.remember(season, numbers);
  }

  async unmark(season, number) {
    await run(this.deleteFrom(season).eq('episode', number));
    this.watched.get(season)?.delete(number);
  }

  async unmarkSeason(season) {
    await run(this.deleteFrom(season));
    this.watched.delete(season);
  }

  deleteFrom(season) {
    return supabase
      .from('watched_episodes')
      .delete()
      .eq('tmdb_id', this.id)
      .eq('season', season);
  }

  // Серії, які вже вийшли. Якщо TMDB не знає жодної дати, вважаємо, що вийшли всі
  async getAvailable(season) {
    const episodes = await this.loadEpisodes(season);
    const available = episodes.some(({ air_date }) => air_date)
      ? episodes.filter(isAired)
      : episodes;
    return available.map(({ episode_number }) => episode_number);
  }

  // Наступна після останньої переглянутої. Спецвипуски (сезон 0) не враховуємо
  async findNext() {
    const last = Math.max(...this.getStartedSeasons());
    const lastEpisode = Math.max(...this.watched.get(last));
    for (const { season_number } of this.seasons) {
      if (season_number < last || season_number === 0) continue;
      const numbers = await this.getAvailable(season_number);
      const next = numbers.find(number => season_number > last || number > lastEpisode);
      if (next) return { season: season_number, episode: next };
      // Далі лише ще не оголошені сезони, зайвих запитів не робимо
      if (season_number > last) return null;
    }
    return null;
  }

  getStartedSeasons() {
    return [...this.watched.keys()].filter(season => season > 0 && this.countWatched(season));
  }

  async getProgress() {
    await this.loadWatched();
    const started = this.getStartedSeasons();
    if (!started.length) return '';

    await this.loadSeasons();
    const count = started.reduce((sum, season) => sum + this.countWatched(season), 0);
    const next = await this.findNext();
    return next
      ? `Переглянуто серій: ${count}. Далі: сезон ${next.season}, серія ${next.episode}.`
      : `Переглянуто серій: ${count}. Нових поки немає.`;
  }
}
