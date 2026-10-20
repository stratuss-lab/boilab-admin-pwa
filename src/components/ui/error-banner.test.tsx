import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ErrorBanner } from '@/components/ui/error-banner';

describe('ErrorBanner', () => {
  it('renders a user-friendly message for known error codes', () => {
    const error = {
      status: 409,
      code: 'CONFLICT',
      message: 'Conflict details',
      requestId: 'req_1',
    };
    render(<ErrorBanner error={error} onDismiss={() => {}} />);

    const headings = screen.getAllByText(/conflict/i);
    expect(headings.length).toBeGreaterThan(0);
    expect(screen.getByText(/reload/i)).toBeInTheDocument();
    expect(screen.getByText(/Request ID: req_1/)).toBeInTheDocument();
  });

  it('renders unknown errors gracefully', () => {
    const error = {
      status: 500,
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong on our end.',
    };
    render(<ErrorBanner error={error} onDismiss={() => {}} />);

    expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();
    expect(screen.getByText('Error')).toBeInTheDocument();
  });

  it('shows dismiss button', () => {
    const onDismiss = vi.fn();
    render(
      <ErrorBanner
        error={{ status: 500, code: 'INTERNAL_ERROR', message: 'Error' }}
        onDismiss={onDismiss}
      />,
    );

    expect(
      screen.getByRole('button', { name: /dismiss/i }),
    ).toBeInTheDocument();
    screen.getByRole('button', { name: /dismiss/i }).click();
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('hides retry button for auth errors (401/403)', () => {
    const error = {
      status: 401,
      code: 'INVALID_TOKEN',
      message: 'Session expired',
    };
    render(
      <ErrorBanner error={error} onDismiss={() => {}} onRetry={() => {}} />,
    );

    expect(
      screen.queryByRole('button', { name: /retry/i }),
    ).not.toBeInTheDocument();
  });

  it('shows retry button for non-auth errors', () => {
    const onRetry = vi.fn();
    render(
      <ErrorBanner
        error={{ status: 500, code: 'INTERNAL_ERROR', message: 'Error' }}
        onDismiss={() => {}}
        onRetry={onRetry}
      />,
    );

    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
    screen.getByRole('button', { name: /retry/i }).click();
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
