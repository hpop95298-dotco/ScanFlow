import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import { setLocale } from '../i18n';

afterEach(async () => {
  cleanup();
  await setLocale('en');
});
