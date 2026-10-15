// Copyright (C) 2017-2026 Smart code 203358507

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePlatform } from '../Platform';

type DownloadsContextValue = {
    // Only the desktop app can save files, the web version hides every download control.
    available: boolean,
    downloads: Download[],
    get: (id: string) => Download | null,
    start: (request: DownloadRequest) => void,
    pause: (id: string) => void,
    resume: (id: string) => void,
    remove: (id: string) => void,
};

const DownloadsContext = createContext<DownloadsContextValue>({
    available: false,
    downloads: [],
    get: () => null,
    start: () => { /* not available */ },
    pause: () => { /* not available */ },
    resume: () => { /* not available */ },
    remove: () => { /* not available */ },
});

type Props = {
    children: React.ReactNode,
};

const DownloadsProvider = ({ children }: Props) => {
    const { shell } = usePlatform();
    const available = shell.active && shell.capabilities.downloads;
    const [downloads, setDownloads] = useState<Download[]>([]);
    const shellRef = useRef(shell);
    shellRef.current = shell;

    useEffect(() => {
        if (!available) {
            setDownloads([]);
            return;
        }

        const onChanged = (list: Download[]) => {
            setDownloads(Array.isArray(list) ? list : []);
        };

        shellRef.current.on('downloads-changed', onChanged);
        shellRef.current.send('downloads-list', {});

        return () => {
            shellRef.current.off('downloads-changed', onChanged);
        };
    }, [available]);

    const get = useCallback((id: string) => {
        return downloads.find((download) => download.id === id) ?? null;
    }, [downloads]);

    const start = useCallback((request: DownloadRequest) => {
        available && shellRef.current.send('download-start', request);
    }, [available]);

    const pause = useCallback((id: string) => {
        available && shellRef.current.send('download-pause', id);
    }, [available]);

    const resume = useCallback((id: string) => {
        available && shellRef.current.send('download-resume', id);
    }, [available]);

    const remove = useCallback((id: string) => {
        available && shellRef.current.send('download-remove', id);
    }, [available]);

    const value = useMemo(() => ({
        available,
        downloads,
        get,
        start,
        pause,
        resume,
        remove,
    }), [available, downloads, get, start, pause, resume, remove]);

    return (
        <DownloadsContext.Provider value={value}>
            {children}
        </DownloadsContext.Provider>
    );
};

const useDownloads = () => useContext(DownloadsContext);

export {
    DownloadsProvider,
    useDownloads,
};
