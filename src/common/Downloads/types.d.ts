type DownloadState = 'queued' | 'downloading' | 'paused' | 'completed' | 'failed';

// What the UI stores with a download so it can show and play it offline.
type DownloadMeta = {
    type: string,
    metaId: string,
    videoId: string | null,
    name: string | null,
    poster: string | null,
    season: number | null,
    episode: number | null,
    episodeTitle: string | null,
    playerLink: string | null,
};

type Download = {
    id: string,
    url: string,
    title: string,
    meta: DownloadMeta,
    path: string,
    state: DownloadState,
    totalBytes: number | null,
    downloadedBytes: number,
    error: string | null,
    createdAt: number,
};

type DownloadRequest = {
    id: string,
    url: string,
    title: string,
    meta: DownloadMeta,
};
