// Copyright (C) 2017-2026 Smart code 203358507

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useSearchParams } from 'react-router-dom';
import classNames from 'classnames';
import Icon from '@stremio/stremio-icons/react';
import { useToast, useOnScrollToBottom } from 'stremio/common';
import { Button, MainNavBars, MultiselectMenu, TextInput } from 'stremio/components';
import {
    LANGUAGES, RATINGS, REGIONS, SORTS, activeFilterCount, filtersToParams, parseFilters, runtimesFor, yearOptions,
    type Filters,
} from './filters';
import { getGenres, getImdbId, getProviders, getStoredKey, logoUrl, posterUrl, storeKey, type Genre, type Provider } from './tmdb';
import useExplore from './useExplore';
import styles from './Explore.less';

const SCROLL_THRESHOLD = 600;
const PROVIDER_LIMIT = 18;

const KeySetup = ({ onSave, invalid }: { onSave: (key: string) => void, invalid: boolean }) => {
    const [value, setValue] = useState('');
    const save = useCallback(() => onSave(value), [onSave, value]);
    return (
        <div className={styles['setup']}>
            <Icon className={styles['setup-icon']} name={'filters'} />
            <div className={styles['setup-title']}>Explore needs a TMDB key</div>
            <div className={styles['setup-text']}>
                Explore searches The Movie Database with your own free key. Make a TMDB account, open
                Settings → API, and paste the <b>API Key</b> (or the <b>API Read Access Token</b>) here.
                It is kept only on this computer.
            </div>
            {invalid ? <div className={styles['setup-error']}>TMDB did not accept that key. Check it and try again.</div> : null}
            <div className={styles['setup-row']}>
                <TextInput
                    className={styles['setup-input']}
                    type={'password'}
                    placeholder={'TMDB API key or read access token'}
                    value={value}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) => setValue(event.target.value)}
                    onSubmit={save}
                />
                <Button className={styles['setup-button']} onClick={save}>Save</Button>
            </div>
            <Button className={styles['setup-link']} href={'https://www.themoviedb.org/settings/api'} target={'_blank'}>
                Get a key at themoviedb.org
            </Button>
        </div>
    );
};

type Option = { label: string, value: string | number | null };

const Select = ({ title, options, value, onSelect, active }: { title: string, options: Option[], value: string | number | null, onSelect: (value: any) => void, active: boolean }) => (
    <MultiselectMenu
        className={classNames(styles['select'], { [styles['active']]: active })}
        title={() => active ? options.find((o) => o.value === value)?.label ?? title : title}
        options={options}
        value={value}
        onSelect={onSelect}
    />
);

const Explore = () => {
    const navigate = useNavigate();
    const toast = useToast();
    const [searchParams, setSearchParams] = useSearchParams();
    const filters = useMemo(() => parseFilters(searchParams), [searchParams]);
    const [apiKey, setApiKey] = useState(getStoredKey);
    const [editingKey, setEditingKey] = useState(false);
    const [genres, setGenres] = useState<Genre[]>([]);
    const [providers, setProviders] = useState<Provider[]>([]);
    const [opening, setOpening] = useState<number | null>(null);
    const explore = useExplore(apiKey, filters);

    const update = useCallback((patch: Partial<Filters>) => {
        setSearchParams(filtersToParams({ ...filters, ...patch }), { replace: true });
    }, [filters, setSearchParams]);

    useEffect(() => {
        if (!apiKey) return;
        let live = true;
        getGenres(apiKey, filters.type).then((list) => live && setGenres(list)).catch(() => live && setGenres([]));
        getProviders(apiKey, filters.type, filters.region).then((list) => live && setProviders(list)).catch(() => live && setProviders([]));
        return () => {
            live = false;
        };
    }, [apiKey, filters.type, filters.region]);

    const onSaveKey = useCallback((key: string) => {
        storeKey(key);
        setApiKey(key.trim());
        setEditingKey(false);
    }, []);

    // One tap: must have. Second tap: must not have. Third tap: off.
    const toggleGenre = useCallback((id: number) => {
        const next = filters.genres.includes(id) ?
            filters.genres.map((g) => g === id ? -id : g)
            : filters.genres.includes(-id) ?
                filters.genres.filter((g) => g !== -id)
                : [...filters.genres, id];
        update({ genres: next });
    }, [filters.genres, update]);

    const toggleProvider = useCallback((id: number) => {
        update({ providers: filters.providers.includes(id) ? filters.providers.filter((p) => p !== id) : [...filters.providers, id] });
    }, [filters.providers, update]);

    const clear = useCallback(() => {
        setSearchParams({ type: filters.type, ...(filters.sort !== 'popularity.desc' ? { sort: filters.sort } : {}) }, { replace: true });
    }, [filters.type, filters.sort, setSearchParams]);

    const openItem = useCallback((event: React.MouseEvent<HTMLElement>) => {
        event.preventDefault();
        const id = Number(event.currentTarget.dataset.id);
        if (!Number.isFinite(id) || opening !== null) return;
        setOpening(id);
        getImdbId(apiKey, filters.type, id)
            .then((imdbId) => {
                if (imdbId === null) {
                    toast.show({ type: 'error', title: 'This title has no IMDb id yet, so add-ons can\'t find it', timeout: 4000 });
                    return;
                }
                navigate(filters.type === 'movie' ? `/detail/movie/${imdbId}/${imdbId}` : `/detail/series/${imdbId}`);
            })
            .catch(() => toast.show({ type: 'error', title: 'Could not reach TMDB', timeout: 4000 }))
            .finally(() => setOpening(null));
    }, [apiKey, filters.type, opening, navigate, toast]);

    const onScroll = useOnScrollToBottom(explore.loadMore, SCROLL_THRESHOLD);

    const years = useMemo(() => yearOptions().map((year) => ({ label: String(year), value: year })), []);
    const filterCount = activeFilterCount(filters);
    const showSetup = !apiKey || explore.invalidKey || editingKey;

    return (
        <MainNavBars className={styles['explore']} route={'explore'}>
            <div className={styles['content']} onScroll={showSetup ? undefined : onScroll}>
                {
                    showSetup ?
                        <KeySetup onSave={onSaveKey} invalid={explore.invalidKey && !editingKey} />
                        :
                        <React.Fragment>
                            <div className={styles['toolbar']}>
                                <div className={styles['segmented']}>
                                    <Button className={classNames(styles['segment'], { [styles['selected']]: filters.type === 'movie' })} onClick={() => update({ type: 'movie', genres: [], providers: [], runtime: null })}>Movies</Button>
                                    <Button className={classNames(styles['segment'], { [styles['selected']]: filters.type === 'tv' })} onClick={() => update({ type: 'tv', genres: [], providers: [], runtime: null })}>Series</Button>
                                </div>
                                <Button className={classNames(styles['pill'], { [styles['selected']]: filters.anime })} onClick={() => update({ anime: !filters.anime })}>Anime</Button>
                                <div className={styles['spacer']} />
                                <div className={styles['count']}>
                                    {explore.totalResults !== null ? `${explore.totalResults.toLocaleString()} titles` : ''}
                                </div>
                                <Select
                                    title={'Sort'}
                                    options={SORTS.filter(({ types }) => !types || types.includes(filters.type)).map(({ value, label }) => ({ value, label }))}
                                    value={filters.sort}
                                    onSelect={(sort: string) => update({ sort })}
                                    active={true}
                                />
                                <Button className={styles['icon-button']} title={'Change TMDB key'} onClick={() => setEditingKey(true)}>
                                    <Icon className={styles['icon']} name={'settings'} />
                                </Button>
                            </div>

                            <div className={styles['row']}>
                                <Select title={'From year'} options={[{ label: 'Any year', value: null }, ...years]} value={filters.from} onSelect={(from: number | null) => update({ from })} active={filters.from !== null} />
                                <Select title={'To year'} options={[{ label: 'Any year', value: null }, ...years]} value={filters.to} onSelect={(to: number | null) => update({ to })} active={filters.to !== null} />
                                <Select title={'Rating'} options={[{ label: 'Any rating', value: null }, ...RATINGS.map((r) => ({ label: `★ ${r}+`, value: r }))]} value={filters.rating} onSelect={(rating: number | null) => update({ rating })} active={filters.rating !== null} />
                                <Select title={'Length'} options={[{ label: 'Any length', value: null }, ...runtimesFor(filters.type).map(([value, { label }]) => ({ value, label }))]} value={filters.runtime} onSelect={(runtime: string | null) => update({ runtime })} active={filters.runtime !== null} />
                                {
                                    filters.anime ? null :
                                        <Select title={'Language'} options={[{ label: 'Any language', value: null }, ...LANGUAGES]} value={filters.language} onSelect={(language: string | null) => update({ language })} active={filters.language !== null} />
                                }
                                <Select title={'Region'} options={REGIONS} value={filters.region} onSelect={(region: string) => update({ region, providers: [] })} active={false} />
                                {
                                    filterCount > 0 ?
                                        <Button className={styles['clear']} onClick={clear}>Clear ({filterCount})</Button>
                                        : null
                                }
                            </div>

                            <div className={styles['chips']}>
                                {genres.map(({ id, name }) => {
                                    const state = filters.genres.includes(id) ? 'include' : filters.genres.includes(-id) ? 'exclude' : null;
                                    return (
                                        <Button
                                            key={id}
                                            className={classNames(styles['chip'], state && styles[state])}
                                            title={state === 'include' ? 'Must have — tap to exclude' : state === 'exclude' ? 'Excluded — tap to clear' : 'Tap to require'}
                                            onClick={() => toggleGenre(id)}
                                        >
                                            {state === 'exclude' ? <span className={styles['chip-mark']}>−</span> : null}
                                            {name}
                                        </Button>
                                    );
                                })}
                            </div>

                            {
                                providers.length ?
                                    <div className={styles['providers']}>
                                        <div className={styles['providers-label']}>Streaming on</div>
                                        {providers.slice(0, PROVIDER_LIMIT).map(({ provider_id, provider_name, logo_path }) => (
                                            <Button
                                                key={provider_id}
                                                className={classNames(styles['provider'], { [styles['selected']]: filters.providers.includes(provider_id) })}
                                                title={provider_name}
                                                onClick={() => toggleProvider(provider_id)}
                                            >
                                                {logo_path ? <img className={styles['provider-logo']} src={logoUrl(logo_path) ?? undefined} alt={''} /> : null}
                                                <span>{provider_name}</span>
                                            </Button>
                                        ))}
                                    </div>
                                    : null
                            }

                            {
                                explore.items.length ?
                                    <div className={styles['grid']}>
                                        {explore.items.map((item) => (
                                            <Button
                                                key={item.id}
                                                className={classNames(styles['item'], { [styles['opening']]: opening === item.id })}
                                                title={item.title ?? item.name ?? ''}
                                                data-id={item.id}
                                                onClick={openItem}
                                            >
                                                <div className={styles['poster']}>
                                                    {
                                                        item.poster_path ?
                                                            <img className={styles['poster-image']} src={posterUrl(item.poster_path) ?? undefined} alt={''} loading={'lazy'} />
                                                            :
                                                            <Icon className={styles['poster-fallback']} name={filters.type === 'movie' ? 'movies' : 'series'} />
                                                    }
                                                    {
                                                        item.vote_average > 0 ?
                                                            <div className={styles['rating']}>★ {item.vote_average.toFixed(1)}</div>
                                                            : null
                                                    }
                                                </div>
                                                <div className={styles['name']}>{item.title ?? item.name}</div>
                                                <div className={styles['year']}>{(item.release_date || item.first_air_date || '').slice(0, 4)}</div>
                                            </Button>
                                        ))}
                                    </div>
                                    : null
                            }

                            {
                                explore.error !== null ?
                                    <div className={styles['message']}>
                                        {explore.error}
                                        <Button className={styles['retry']} onClick={explore.retry}>Try again</Button>
                                    </div>
                                    : explore.loading ?
                                        <div className={styles['message']}>Loading…</div>
                                        : explore.items.length === 0 && explore.totalResults === 0 ?
                                            <div className={styles['message']}>Nothing matches all of these filters. Try removing one.</div>
                                            : explore.hasMore ?
                                                <Button className={styles['more']} onClick={explore.loadMore}>Load more</Button>
                                                : null
                            }
                        </React.Fragment>
                }
            </div>
        </MainNavBars>
    );
};

export default Explore;
