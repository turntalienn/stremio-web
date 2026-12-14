// Copyright (C) 2017-2026 Smart code 203358507

// A small client for the TMDB v3 API, used by the Explore page.
// The key is the user's own: a v3 API key (32 hex characters) or a v4 read access token.

const API = 'https://api.themoviedb.org/3';
const IMAGES = 'https://image.tmdb.org/t/p';
const KEY_STORAGE = 'explore_tmdb_key';

export type ExploreType = 'movie' | 'tv';

export type TmdbItem = {
    id: number,
    title?: string,
    name?: string,
    poster_path: string | null,
    release_date?: string,
    first_air_date?: string,
    vote_average: number,
};

export type DiscoverPage = {
    page: number,
    total_pages: number,
    total_results: number,
    results: TmdbItem[],
};

export type Genre = { id: number, name: string };
export type Provider = { provider_id: number, provider_name: string, display_priority: number, logo_path: string | null };

export const getStoredKey = (): string => {
    try {
        return localStorage.getItem(KEY_STORAGE) ?? '';
    } catch {
        return '';
    }
};

export const storeKey = (key: string) => {
    const trimmed = key.trim();
    if (trimmed.length > 0) {
        localStorage.setItem(KEY_STORAGE, trimmed);
    } else {
        localStorage.removeItem(KEY_STORAGE);
    }
};

const isBearerToken = (key: string) => key.length > 40;

export class TmdbError extends Error {
    status: number;
    constructor(status: number, message: string) {
        super(message);
        this.status = status;
    }
}

const cache = new Map<string, Promise<unknown>>();

export const tmdbGet = <T>(key: string, path: string, params: Record<string, string | number | undefined> = {}, cached = false): Promise<T> => {
    const url = new URL(API + path);
    Object.entries(params).forEach(([name, value]) => {
        if (value !== undefined && value !== '') {
            url.searchParams.set(name, String(value));
        }
    });
    if (!isBearerToken(key)) {
        url.searchParams.set('api_key', key);
    }

    const cacheKey = `${key.slice(-6)} ${url.toString()}`;
    if (cached && cache.has(cacheKey)) {
        return cache.get(cacheKey) as Promise<T>;
    }

    const request = fetch(url.toString(), {
        headers: isBearerToken(key) ? { Authorization: `Bearer ${key}`, Accept: 'application/json' } : { Accept: 'application/json' },
    }).then(async (response) => {
        if (!response.ok) {
            const body = await response.json().catch(() => null);
            throw new TmdbError(response.status, body?.status_message ?? `TMDB error ${response.status}`);
        }
        return response.json() as Promise<T>;
    });

    if (cached) {
        cache.set(cacheKey, request);
        request.catch(() => cache.delete(cacheKey));
    }
    return request;
};

export const posterUrl = (path: string | null) => path ? `${IMAGES}/w342${path}` : null;
export const logoUrl = (path: string | null) => path ? `${IMAGES}/w92${path}` : null;

export const getGenres = (key: string, type: ExploreType) =>
    tmdbGet<{ genres: Genre[] }>(key, `/genre/${type}/list`, { language: 'en-US' }, true).then(({ genres }) => genres);

export const getProviders = (key: string, type: ExploreType, region: string) =>
    tmdbGet<{ results: Provider[] }>(key, `/watch/providers/${type}`, { watch_region: region, language: 'en-US' }, true)
        .then(({ results }) => [...results].sort((a, b) => a.display_priority - b.display_priority));

// TMDB titles have to be matched to an IMDb id so the normal details page (and every stream add-on) can use them.
export const getImdbId = (key: string, type: ExploreType, id: number) =>
    tmdbGet<{ imdb_id: string | null }>(key, `/${type}/${id}/external_ids`, {}, true).then(({ imdb_id }) => imdb_id || null);
