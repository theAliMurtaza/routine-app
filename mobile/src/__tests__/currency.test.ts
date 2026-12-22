import { formatCurrency } from '@/utils/currency';

describe('formatCurrency', () => {
  it('formats standard USD amounts', () => {
    expect(formatCurrency(1250.5, 'USD')).toBe('$1,250.50');
  });

  it('formats zero-decimal currencies like JPY and PKR', () => {
    expect(formatCurrency(4500, 'JPY')).toBe('¥4,500');
    expect(formatCurrency(15000, 'PKR')).toBe('PKR 15,000');
  });

  it('formats compact amounts cleanly', () => {
    expect(formatCurrency(2450, 'USD', { compact: true })).toBe('$2.5k');
  });

  it('handles negative values and explicit positive signs', () => {
    expect(formatCurrency(-42.1, 'EUR')).toBe('-€42.10');
    expect(formatCurrency(19.99, 'GBP', { showSign: true })).toBe('+£19.99');
  });
});
