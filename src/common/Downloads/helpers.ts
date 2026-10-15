// Copyright (C) 2017-2026 Smart code 203358507

export type EpisodeInfo = {
    type: string,
    metaId: string,
    videoId?: string | null,
    name?: string | null,
    poster?: string | null,
    season?: number | null,
    episode?: number | null,
    episodeTitle?: string | null,
};

const pad = (value: number) => String(value).padStart(2, '0');

// One download per episode (or per movie), whichever stream it came from.
const getDownloadId = ({ metaId, videoId }: Pick<DownloadMeta, 'metaId' | 'videoId'>) => {
    return videoId && videoId !== metaId ? videoId : metaId;
};

const getDownloadTitle = (meta: DownloadMeta) => {
    const episode = typeof meta.season === 'number' && typeof meta.episode === 'number' ?
        `S${pad(meta.season)}E${pad(meta.episode)}` : null;
    const parts = [meta.name ?? meta.metaId, episode, meta.episodeTitle].filter((part) => typeof part === 'string' && part.length > 0);
    return parts.join(' - ');
};

const createDownloadRequest = (url: string, info: EpisodeInfo, playerLink?: string | null): DownloadRequest => {
    const meta: DownloadMeta = {
        type: info.type,
        metaId: info.metaId,
        videoId: info.videoId ?? null,
        name: info.name ?? null,
        poster: info.poster ?? null,
        season: info.season ?? null,
        episode: info.episode ?? null,
        episodeTitle: info.episodeTitle ?? null,
        playerLink: playerLink ?? null,
    };

    return {
        id: getDownloadId(meta),
        url,
        title: getDownloadTitle(meta),
        meta,
    };
};

const getFileUrl = (path: string) => {
    return 'file://' + path.split('/').map(encodeURIComponent).join('/');
};

// Reuses the original player link so watch progress still goes to the right library item,
// only swapping the online stream for the downloaded file.
const getOfflinePlayerPath = (encodedStream: string, playerLink: string | null) => {
    const stream = encodeURIComponent(encodedStream);
    const segments = typeof playerLink === 'string' ?
        playerLink.replace(/^#?\/player\//, '').split('/') : [];

    return segments.length === 6 ?
        `/player/${[stream, ...segments.slice(1)].join('/')}`
        :
        `/player/${stream}`;
};

export {
    getDownloadId,
    getDownloadTitle,
    createDownloadRequest,
    getFileUrl,
    getOfflinePlayerPath,
};
