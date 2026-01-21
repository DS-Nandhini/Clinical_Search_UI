import { describe, it, expect } from 'vitest';
import { cn } from '@utils/cn';

describe('cn utility function', () => {
  it('merges class names', () => {
    const result = cn('px-4', 'py-2');
    expect(result).toBe('px-4 py-2');
  });

  it('handles conditional classes', () => {
    const isActive = true;
    const result = cn('base', isActive && 'active');
    expect(result).toBe('base active');
  });

  it('handles falsy values', () => {
    const result = cn('base', false && 'hidden', null, undefined);
    expect(result).toBe('base');
  });

  it('merges Tailwind conflicts correctly', () => {
    const result = cn('px-4 px-8');
    expect(result).toBe('px-8');
  });

  it('handles array of classes', () => {
    const result = cn(['px-4', 'py-2']);
    expect(result).toBe('px-4 py-2');
  });
});
