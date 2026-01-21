import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Button } from '@components/common';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>{children}</BrowserRouter>
  </QueryClientProvider>
);

describe('Button Component', () => {
  it('renders button with text', () => {
    render(<Button>Click me</Button>, { wrapper });
    expect(screen.getByRole('button', { name: /click me/i })).toBeInTheDocument();
  });

  it('renders loading state', () => {
    render(<Button isLoading>Loading</Button>, { wrapper });
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('renders with variant classes', () => {
    render(<Button variant="secondary">Secondary</Button>, { wrapper });
    expect(screen.getByRole('button')).toHaveClass('bg-secondary-100');
  });

  it('renders with size classes', () => {
    render(<Button size="lg">Large</Button>, { wrapper });
    expect(screen.getByRole('button')).toHaveClass('px-6');
  });

  it('handles disabled state', () => {
    render(<Button disabled>Disabled</Button>, { wrapper });
    expect(screen.getByRole('button')).toBeDisabled();
  });
});
