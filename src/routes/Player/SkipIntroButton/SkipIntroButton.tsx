// Copyright (C) 2017-2026 Smart code 203358507

import React from 'react';
import classNames from 'classnames';
import { useTranslation } from 'react-i18next';
import Icon from '@stremio/stremio-icons/react';
import { Button } from 'stremio/components';
import styles from './SkipIntroButton.less';

type Props = {
    className: string,
    onClick: () => void,
};

const SkipIntroButton = ({ className, onClick }: Props) => {
    const { t } = useTranslation();

    return (
        <Button className={classNames(className, styles['skip-intro-button'])} onClick={onClick}>
            <div className={styles['label']}>{t('PLAYER_SKIP_INTRO')}</div>
            <Icon className={styles['icon']} name={'play'} />
        </Button>
    );
};

export default SkipIntroButton;
