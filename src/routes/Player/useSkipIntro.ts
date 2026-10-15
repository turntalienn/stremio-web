// Copyright (C) 2017-2026 Smart code 203358507

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

// All times are in milliseconds, like the player's own video state.
type IntroRange = {
    start: number,
    end: number,
};

type SeriesInfo = {
    season: number,
    episode: number,
} | null;

type Props = {
    seriesId: string | null,
    seriesInfo: SeriesInfo,
    time: number | null,
    duration: number | null,
    onSkip: (time: number) => void,
};

const STORAGE_PREFIX = 'skipIntro:';
const AUTO_SKIP_KEY = 'skipIntro.auto';
// Hide the button just before the intro ends so it does not flash after a skip.
const END_MARGIN = 1000;
const MIN_INTRO_LENGTH = 5 * 1000;
const MAX_INTRO_LENGTH = 5 * 60 * 1000;

const readStorage = (key: string): string | null => {
    try {
        return window.localStorage.getItem(key);
    } catch {
        return null;
    }
};

const writeStorage = (key: string, value: string | null) => {
    try {
        value === null ? window.localStorage.removeItem(key) : window.localStorage.setItem(key, value);
    } catch {
        // Storage can be unavailable, the feature then works for this session only.
    }
};

const isValidRange = (range: unknown): range is IntroRange => {
    if (range === null || typeof range !== 'object') return false;
    const { start, end } = range as IntroRange;
    return Number.isFinite(start) && Number.isFinite(end) && start >= 0 &&
        end - start >= MIN_INTRO_LENGTH && end - start <= MAX_INTRO_LENGTH;
};

const readRange = (key: string): IntroRange | null => {
    const value = readStorage(key);
    if (value === null) return null;
    try {
        const range = JSON.parse(value);
        return isValidRange(range) ? range : null;
    } catch {
        return null;
    }
};

// A season range wins over the series range, since intros often change between seasons.
const storageKeys = (seriesId: string, season: number | null) => ({
    season: season !== null ? `${STORAGE_PREFIX}${seriesId}:${season}` : null,
    series: `${STORAGE_PREFIX}${seriesId}`,
});

const useSkipIntro = ({ seriesId, seriesInfo, time, duration, onSkip }: Props) => {
    const [range, setRange] = useState<IntroRange | null>(null);
    const [pendingStart, setPendingStart] = useState<number | null>(null);
    const [autoSkip, setAutoSkipState] = useState(() => readStorage(AUTO_SKIP_KEY) === 'true');
    const autoSkippedRef = useRef<string | null>(null);

    const season = seriesInfo?.season ?? null;
    const keys = useMemo(() => {
        return seriesId !== null ? storageKeys(seriesId, season) : null;
    }, [seriesId, season]);

    useEffect(() => {
        setPendingStart(null);
        if (keys === null) {
            setRange(null);
            return;
        }
        setRange((keys.season !== null ? readRange(keys.season) : null) ?? readRange(keys.series));
    }, [keys]);

    const episodeKey = seriesId !== null && seriesInfo !== null ?
        `${seriesId}:${seriesInfo.season}:${seriesInfo.episode}` : seriesId;

    const active = range !== null && time !== null &&
        (duration === null || range.end <= duration) &&
        time >= range.start && time < range.end - END_MARGIN;

    const skip = useCallback(() => {
        if (range !== null) {
            onSkip(range.end);
        }
    }, [range, onSkip]);

    useEffect(() => {
        if (active && autoSkip && autoSkippedRef.current !== episodeKey) {
            // Only auto skip once per episode, so seeking back into the intro lets it play.
            autoSkippedRef.current = episodeKey;
            skip();
        }
    }, [active, autoSkip, episodeKey, skip]);

    const markStart = useCallback(() => {
        if (time === null || keys === null) return false;
        setPendingStart(time);
        return true;
    }, [time, keys]);

    // Saves for the whole series and for this season, so later seasons
    // fall back to it until they get their own range.
    const markEnd = useCallback((): IntroRange | null => {
        if (time === null || keys === null || pendingStart === null) return null;
        const next = { start: pendingStart, end: time };
        if (!isValidRange(next)) return null;
        const value = JSON.stringify(next);
        keys.season !== null && writeStorage(keys.season, value);
        writeStorage(keys.series, value);
        setRange(next);
        setPendingStart(null);
        return next;
    }, [time, keys, pendingStart]);

    const clear = useCallback(() => {
        if (keys === null) return;
        keys.season !== null && writeStorage(keys.season, null);
        writeStorage(keys.series, null);
        setRange(null);
        setPendingStart(null);
    }, [keys]);

    const setAutoSkip = useCallback((value: boolean) => {
        writeStorage(AUTO_SKIP_KEY, String(value));
        setAutoSkipState(value);
    }, []);

    return {
        range,
        active,
        marking: pendingStart !== null,
        autoSkip,
        skip,
        markStart,
        markEnd,
        clear,
        setAutoSkip,
    };
};

export default useSkipIntro;
