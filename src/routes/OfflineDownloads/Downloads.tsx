// Copyright (C) 2017-2026 Smart code 203358507

import React, { useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import classNames from 'classnames';
import Icon from '@stremio/stremio-icons/react';
import { useCore } from 'stremio/core';
import { useToast } from 'stremio/common';
import { useDownloads, getFileUrl, getOfflinePlayerPath } from 'stremio/common/Downloads';
import { Button, Image, MainNavBars } from 'stremio/components';
import styles from './Downloads.less';

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];

const formatBytes = (bytes: number) => {
    let value = bytes;
    let unit = 0;
    while (value >= 1024 && unit < UNITS.length - 1) {
        value /= 1024;
        unit++;
    }
    return `${value.toFixed(unit < 2 ? 0 : 1)} ${UNITS[unit]}`;
};

type ItemProps = {
    download: Download,
    onPlay: (download: Download) => void,
    onPause: (id: string) => void,
    onResume: (id: string) => void,
    onRemove: (id: string) => void,
};

const DownloadItem = ({ download, onPlay, onPause, onResume, onRemove }: ItemProps) => {
    const { t } = useTranslation();
    const { state, totalBytes, downloadedBytes } = download;
    const percent = totalBytes ? Math.min(100, Math.floor(downloadedBytes / totalBytes * 100)) : null;

    const status = useMemo(() => {
        switch (state) {
            case 'completed':
                return totalBytes !== null ? formatBytes(totalBytes) : t('DOWNLOADS_STATE_COMPLETED');
            case 'downloading':
                return totalBytes !== null ?
                    `${percent}% · ${formatBytes(downloadedBytes)} / ${formatBytes(totalBytes)}`
                    :
                    formatBytes(downloadedBytes);
            case 'failed':
                return `${t('DOWNLOADS_STATE_FAILED')}${download.error ? `: ${download.error}` : ''}`;
            case 'paused':
                return `${t('DOWNLOADS_STATE_PAUSED')}${percent !== null ? ` · ${percent}%` : ''}`;
            default:
                return t('DOWNLOADS_STATE_QUEUED');
        }
    }, [state, totalBytes, downloadedBytes, percent, download.error, t]);

    const renderPosterFallback = useCallback(() => (
        <Icon className={styles['poster-placeholder']} name={'movies'} />
    ), []);

    return (
        <div className={classNames(styles['download'], styles[state])}>
            <div className={styles['poster-container']}>
                <Image
                    className={styles['poster']}
                    src={download.meta?.poster ?? undefined}
                    alt={' '}
                    renderFallback={renderPosterFallback}
                />
            </div>
            <div className={styles['info']}>
                <div className={styles['title']} title={download.title}>{download.title}</div>
                <div className={styles['status']} title={download.path}>{status}</div>
                {
                    state !== 'completed' && percent !== null ?
                        <div className={styles['progress-bar']}>
                            <div className={styles['progress']} style={{ width: `${percent}%` }} />
                        </div>
                        :
                        null
                }
            </div>
            <div className={styles['actions']}>
                {
                    state === 'completed' ?
                        <Button className={classNames(styles['action'], styles['primary'])} title={t('DOWNLOADS_PLAY')} onClick={() => onPlay(download)}>
                            <Icon className={styles['icon']} name={'play'} />
                        </Button>
                        :
                        state === 'downloading' || state === 'queued' ?
                            <Button className={styles['action']} title={t('DOWNLOADS_PAUSE')} onClick={() => onPause(download.id)}>
                                <Icon className={styles['icon']} name={'pause'} />
                            </Button>
                            :
                            <Button className={styles['action']} title={t('DOWNLOADS_RESUME')} onClick={() => onResume(download.id)}>
                                <Icon className={styles['icon']} name={'download'} />
                            </Button>
                }
                <Button className={styles['action']} title={t('DOWNLOADS_REMOVE')} onClick={() => onRemove(download.id)}>
                    <Icon className={styles['icon']} name={'bin'} />
                </Button>
            </div>
        </div>
    );
};

const Downloads = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const core = useCore();
    const toast = useToast();
    const downloads = useDownloads();

    const sorted = useMemo(() => {
        return [...downloads.downloads].sort((a, b) => b.createdAt - a.createdAt);
    }, [downloads.downloads]);

    const onPlay = useCallback(async (download: Download) => {
        try {
            const encoded = await core.transport.encodeStream({
                name: download.title,
                description: download.title,
                url: getFileUrl(download.path),
            });
            navigate(getOfflinePlayerPath(encoded, download.meta?.playerLink ?? null));
        } catch (e) {
            console.error('Downloads', 'Failed to play download', e);
            toast.show({ type: 'error', title: t('DOWNLOADS_PLAY_FAILED'), timeout: 4000 });
        }
    }, [core.transport, navigate, toast, t]);

    const { remove } = downloads;
    const onRemove = useCallback((id: string) => {
        if (window.confirm(t('DOWNLOADS_REMOVE_CONFIRM'))) {
            remove(id);
        }
    }, [remove, t]);

    return (
        <MainNavBars className={styles['downloads-container']} route={'offline-downloads'}>
            <div className={classNames(styles['content'], 'animation-fade-in')}>
                <div className={styles['header']}>{t('DOWNLOADS')}</div>
                {
                    !downloads.available ?
                        <div className={styles['message']}>{t('DOWNLOADS_UNAVAILABLE')}</div>
                        :
                        sorted.length === 0 ?
                            <div className={styles['message']}>{t('DOWNLOADS_EMPTY')}</div>
                            :
                            <div className={styles['list']}>
                                {sorted.map((download) => (
                                    <DownloadItem
                                        key={download.id}
                                        download={download}
                                        onPlay={onPlay}
                                        onPause={downloads.pause}
                                        onResume={downloads.resume}
                                        onRemove={onRemove}
                                    />
                                ))}
                            </div>
                }
            </div>
        </MainNavBars>
    );
};

export default Downloads;
