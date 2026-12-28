import { act, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';
import PageLoader from './PageLoader';

afterEach(() => vi.useRealTimers());

it('shows only the loading screen, then offers a retry when the page hangs', () => {
  vi.useFakeTimers();
  render(<QueryClientProvider client={new QueryClient()}><PageLoader /></QueryClientProvider>);
  expect(screen.getByRole('status', { name: 'Loading' })).toBeTruthy();
  act(() => vi.advanceTimersByTime(15_000));
  expect(screen.queryByRole('status')).toBeNull();
  expect(screen.getByRole('button', { name: /try again/i })).toBeTruthy();
});
