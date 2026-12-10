import { Link, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Compass } from 'lucide-react';
import { L, useLocale } from '../lib/locale';
import { Button } from '../ui/Button';
import { FrameCorners } from '../brand/FrameCorners';

/** 404 rendered inside the shell the user is in. */
export function NotFoundPage({ home = '/' }: { home?: string }) {
  const { t } = useTranslation();
  const { tx } = useLocale();
  const { pathname } = useLocation();
  return (
    <div className="flex flex-col items-center px-6 py-20 text-center">
      <FrameCorners className="mb-6 p-5" size={18}>
        <Compass className="size-9 text-primary" aria-hidden="true" />
      </FrameCorners>
      <p className="tabular text-overline text-text-subtle">404</p>
      <h1 className="mt-2 text-h1 text-text">{t('notFound.title')}</h1>
      <p className="mt-2 max-w-md text-body text-text-muted">
        {t('notFound.body')}{' '}
        <bdi dir="ltr" className="font-mono text-body-sm">
          {pathname}
        </bdi>
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button asChild variant="primary">
          <Link to={home}>
            {home === '/' ? tx(L('Go to home page', 'الذهاب للرئيسية')) : t('notFound.back')}
          </Link>
        </Button>
        <Button icon={ArrowLeft} directionalIcon onClick={() => window.history.back()}>
          {tx(L('Go back', 'رجوع'))}
        </Button>
      </div>
    </div>
  );
}
