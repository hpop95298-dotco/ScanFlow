import { render, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { routes } from '../app/routes';

export function renderApp(path = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return { router, ...render(<RouterProvider router={router} />) };
}

/** Renders a route and waits until its lazily loaded module has rendered. */
export async function openApp(path = '/') {
  const result = renderApp(path);
  await waitFor(() => {
    if (!result.router.state.initialized || result.router.state.navigation.state !== 'idle') {
      throw new Error('router still loading');
    }
    // Every shell renders <main>; the hydrate fallback does not.
    if (!document.querySelector('main')) throw new Error('page not rendered yet');
  });
  return result;
}
