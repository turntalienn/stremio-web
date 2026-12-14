// Copyright (C) 2017-2026 Smart code 203358507

import { useCallback, useEffect, useRef, useState } from 'react';
import { discoverQuery, type Filters } from './filters';
import { tmdbGet, type TmdbError, type DiscoverPage, type TmdbItem } from './tmdb';

// TMDB never serves past page 500.
const MAX_PAGE = 500;
const DEBOUNCE_MS = 250;

type State = {
    items: TmdbItem[],
    page: number,
    totalPages: number,
    totalResults: number | null,
    loading: boolean,
    error: string | null,
    invalidKey: boolean,
};

const EMPTY: State = { items: [], page: 0, totalPages: 1, totalResults: null, loading: false, error: null, invalidKey: false };

const useExplore = (apiKey: string, filters: Filters) => {
    const [state, setState] = useState<State>(EMPTY);
    // Bumped on every filter change so answers to an older query are dropped.
    const generation = useRef(0);
    const filtersKey = JSON.stringify(filters);

    const fetchPage = useCallback((page: number, gen: number) => {
        setState((s) => ({ ...s, loading: true, error: null }));
        tmdbGet<DiscoverPage>(apiKey, `/discover/${filters.type}`, discoverQuery(filters, page))
            .then((response) => {
                if (gen !== generation.current) return;
                setState((s) => {
                    const seen = new Set(page === 1 ? [] : s.items.map(({ id }) => id));
                    const fresh = response.results.filter(({ id }) => !seen.has(id));
                    return {
                        items: page === 1 ? fresh : [...s.items, ...fresh],
                        page,
                        totalPages: Math.min(response.total_pages, MAX_PAGE),
                        totalResults: response.total_results,
                        loading: false,
                        error: null,
                        invalidKey: false,
                    };
                });
            })
            .catch((error: unknown) => {
                if (gen !== generation.current) return;
                // Babel's class transform breaks instanceof on Error subclasses, so check the status field.
                const invalidKey = (error as TmdbError | null)?.status === 401;
                setState((s) => ({
                    ...s,
                    loading: false,
                    invalidKey,
                    error: (error as Error | null)?.message || 'Could not reach TMDB',
                }));
            });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [apiKey, filtersKey]);

    useEffect(() => {
        const gen = ++generation.current;
        if (!apiKey) {
            setState(EMPTY);
            return;
        }

        setState({ ...EMPTY, loading: true });
        const timer = setTimeout(() => fetchPage(1, gen), DEBOUNCE_MS);
        return () => clearTimeout(timer);
    }, [apiKey, fetchPage]);

    const loadMore = useCallback(() => {
        if (state.loading || state.error !== null || state.page >= state.totalPages) return;
        fetchPage(state.page + 1, generation.current);
    }, [state.loading, state.error, state.page, state.totalPages, fetchPage]);

    const retry = useCallback(() => {
        fetchPage(Math.max(1, state.page + (state.items.length ? 1 : 0)), generation.current);
    }, [state.page, state.items.length, fetchPage]);

    return { ...state, hasMore: state.page < state.totalPages, loadMore, retry };
};

export default useExplore;
