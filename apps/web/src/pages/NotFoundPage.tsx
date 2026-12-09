import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <div className="py-16 text-center">
      <p className="text-5xl font-semibold text-fg-muted">404</p>
      <h1 className="mt-4 text-xl font-semibold">{t('notFound.title')}</h1>
      <p className="mt-2 text-sm text-fg-muted">{t('notFound.body')}</p>
      <Link
        to="/"
        className="mt-6 inline-block text-sm font-medium text-brand hover:text-brand-hover"
      >
        {t('notFound.back')}
      </Link>
    </div>
  );
}
