// Copyright (C) 2017-2026 Smart code 203358507

import type { ExploreType } from './tmdb';

// Every filter lives in the URL (?type=tv&genres=35,-27&from=2010...), so Back and reload keep them.
export type Filters = {
    type: ExploreType,
    sort: string,
    genres: number[], // positive id = must have, negative id = must not have
    from: number | null,
    to: number | null,
    rating: number | null,
    runtime: string | null, // key of RUNTIMES
    language: string | null,
    providers: number[],
    region: string,
    anime: boolean,
};

export const DEFAULT_REGION = 'IN';

export const SORTS: { value: string, label: string, types?: ExploreType[] }[] = [
    { value: 'popularity.desc', label: 'Most popular' },
    { value: 'vote_average.desc', label: 'Highest rated' },
    { value: 'newest', label: 'Newest first' },
    { value: 'oldest', label: 'Oldest first' },
    { value: 'vote_count.desc', label: 'Most voted' },
    { value: 'revenue.desc', label: 'Highest grossing', types: ['movie'] },
];

export const RATINGS = [5, 6, 7, 7.5, 8, 8.5];

export const RUNTIMES: Record<string, { label: string, gte?: number, lte?: number }> = {
    short: { label: 'Under 90 min', lte: 89 },
    medium: { label: '90 – 120 min', gte: 90, lte: 120 },
    long: { label: '2 – 2½ hours', gte: 121, lte: 150 },
    epic: { label: 'Over 2½ hours', gte: 151 },
    episode_short: { label: 'Episodes under 30 min', lte: 30 },
    episode_long: { label: 'Episodes 30 min +', gte: 30 },
};

export const runtimesFor = (type: ExploreType) => Object.entries(RUNTIMES)
    .filter(([value]) => type === 'tv' ? value.startsWith('episode_') : !value.startsWith('episode_'));

export const LANGUAGES: { value: string, label: string }[] = [
    { value: 'en', label: 'English' },
    { value: 'hi', label: 'Hindi' },
    { value: 'ja', label: 'Japanese' },
    { value: 'ko', label: 'Korean' },
    { value: 'es', label: 'Spanish' },
    { value: 'fr', label: 'French' },
    { value: 'ta', label: 'Tamil' },
    { value: 'te', label: 'Telugu' },
    { value: 'ml', label: 'Malayalam' },
    { value: 'kn', label: 'Kannada' },
    { value: 'bn', label: 'Bengali' },
    { value: 'mr', label: 'Marathi' },
    { value: 'pa', label: 'Punjabi' },
    { value: 'ur', label: 'Urdu' },
    { value: 'zh', label: 'Chinese' },
    { value: 'cn', label: 'Cantonese' },
    { value: 'th', label: 'Thai' },
    { value: 'tr', label: 'Turkish' },
    { value: 'de', label: 'German' },
    { value: 'it', label: 'Italian' },
    { value: 'pt', label: 'Portuguese' },
    { value: 'ru', label: 'Russian' },
    { value: 'ar', label: 'Arabic' },
    { value: 'fa', label: 'Persian' },
    { value: 'id', label: 'Indonesian' },
    { value: 'da', label: 'Danish' },
    { value: 'sv', label: 'Swedish' },
    { value: 'no', label: 'Norwegian' },
    { value: 'pl', label: 'Polish' },
    { value: 'nl', label: 'Dutch' },
];

export const REGIONS: { value: string, label: string }[] = [
    { value: 'IN', label: 'India' },
    { value: 'US', label: 'United States' },
    { value: 'GB', label: 'United Kingdom' },
    { value: 'CA', label: 'Canada' },
    { value: 'AU', label: 'Australia' },
    { value: 'AE', label: 'UAE' },
    { value: 'SG', label: 'Singapore' },
    { value: 'DE', label: 'Germany' },
    { value: 'FR', label: 'France' },
    { value: 'JP', label: 'Japan' },
    { value: 'KR', label: 'South Korea' },
    { value: 'BR', label: 'Brazil' },
];

const ANIMATION_GENRE = 16;
const FIRST_YEAR = 1920;

export const yearOptions = () => {
    const now = new Date().getFullYear() + 1;
    const years: number[] = [];
    for (let year = now; year >= FIRST_YEAR; year--) years.push(year);
    return years;
};

const numberList = (value: string | null) => (value ?? '').split(',').map(Number).filter((n) => Number.isInteger(n) && n !== 0);
const numberOrNull = (value: string | null) => value !== null && value !== '' && Number.isFinite(Number(value)) ? Number(value) : null;

export const parseFilters = (params: URLSearchParams): Filters => {
    const type: ExploreType = params.get('type') === 'tv' ? 'tv' : 'movie';
    const sort = SORTS.some(({ value, types }) => value === params.get('sort') && (!types || types.includes(type))) ? params.get('sort') as string : 'popularity.desc';
    const runtime = params.get('runtime');
    return {
        type,
        sort,
        genres: numberList(params.get('genres')),
        from: numberOrNull(params.get('from')),
        to: numberOrNull(params.get('to')),
        rating: numberOrNull(params.get('rating')),
        runtime: runtime !== null && runtimesFor(type).some(([value]) => value === runtime) ? runtime : null,
        language: params.get('lang'),
        providers: numberList(params.get('on')).filter((n) => n > 0),
        region: REGIONS.some(({ value }) => value === params.get('region')) ? params.get('region') as string : DEFAULT_REGION,
        anime: params.get('anime') === '1',
    };
};

export const filtersToParams = (filters: Filters): Record<string, string> => {
    const params: Record<string, string> = { type: filters.type };
    if (filters.sort !== 'popularity.desc') params.sort = filters.sort;
    if (filters.genres.length) params.genres = filters.genres.join(',');
    if (filters.from !== null) params.from = String(filters.from);
    if (filters.to !== null) params.to = String(filters.to);
    if (filters.rating !== null) params.rating = String(filters.rating);
    if (filters.runtime !== null) params.runtime = filters.runtime;
    if (filters.language !== null) params.lang = filters.language;
    if (filters.providers.length) params.on = filters.providers.join(',');
    if (filters.region !== DEFAULT_REGION) params.region = filters.region;
    if (filters.anime) params.anime = '1';
    return params;
};

// How many filters narrow the results (for the "Clear (n)" button).
export const activeFilterCount = (filters: Filters) =>
    filters.genres.length + filters.providers.length +
    [filters.from, filters.to, filters.rating, filters.runtime, filters.language].filter((v) => v !== null).length +
    (filters.anime ? 1 : 0);

// Turns the filters into TMDB /discover query parameters.
export const discoverQuery = (filters: Filters, page: number): Record<string, string | number | undefined> => {
    const movie = filters.type === 'movie';
    const dateField = movie ? 'primary_release_date' : 'first_air_date';
    const sort = filters.sort === 'newest' ? `${dateField}.desc` : filters.sort === 'oldest' ? `${dateField}.asc` : filters.sort;

    const include = filters.genres.filter((g) => g > 0);
    const exclude = filters.genres.filter((g) => g < 0).map((g) => -g);
    if (filters.anime && !include.includes(ANIMATION_GENRE)) include.push(ANIMATION_GENRE);

    const today = new Date().toISOString().slice(0, 10);
    const runtime = filters.runtime !== null ? RUNTIMES[filters.runtime] : null;

    // Rating and "best" sorts are noisy with only a handful of votes.
    const minVotes = filters.sort === 'vote_average.desc' ? 300 : filters.rating !== null ? 100 : 10;

    return {
        page,
        language: 'en-US',
        include_adult: 'false',
        include_video: 'false',
        sort_by: sort,
        with_genres: include.length ? include.join(',') : undefined,
        without_genres: exclude.length ? exclude.join(',') : undefined,
        [`${dateField}.gte`]: filters.from !== null ? `${filters.from}-01-01` : undefined,
        // Newest-first would otherwise start with announced titles years away.
        [`${dateField}.lte`]: filters.to !== null ? `${filters.to}-12-31` : (filters.sort === 'newest' ? today : undefined),
        'vote_average.gte': filters.rating ?? undefined,
        'vote_count.gte': minVotes,
        'with_runtime.gte': runtime?.gte,
        'with_runtime.lte': runtime?.lte,
        with_original_language: filters.anime ? 'ja' : (filters.language ?? undefined),
        with_watch_providers: filters.providers.length ? filters.providers.join('|') : undefined,
        watch_region: filters.providers.length ? filters.region : undefined,
        with_watch_monetization_types: filters.providers.length ? 'flatrate|free|ads' : undefined,
    };
};
