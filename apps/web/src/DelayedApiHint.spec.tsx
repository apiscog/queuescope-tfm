// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DelayedApiHint } from './DelayedApiHint';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("avís d'espera de l'API", () => {
  it('distingeix una espera llarga de la durada simulada', () => {
    vi.useFakeTimers();
    render(<DelayedApiHint />);

    expect(screen.queryByText(/servidor pot estar-se reactivant/)).toBeNull();
    act(() => vi.advanceTimersByTime(8000));
    expect(screen.getByText(/servidor pot estar-se reactivant/)).toBeTruthy();
    expect(screen.getByText(/no forma part dels ticks simulats/)).toBeTruthy();
  });
});
