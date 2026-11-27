import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { clearToken } from '../src/lib/tokenStore';
import { resetMockState } from '../src/mocks/handlers';
import { server } from '../src/mocks/server';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetMockState();
  clearToken();
  window.localStorage.clear();
  window.sessionStorage.clear();
});
afterAll(() => server.close());
