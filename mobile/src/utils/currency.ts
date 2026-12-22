import { CurrencyCode, SUPPORTED_CURRENCIES } from '@/types/common';

const CURRENCY_MAP = Object.fromEntries(
  SUPPORTED_CURRENCIES.map((c) => [c.code, c])
) as Record<CurrencyCode, (typeof SUPPORTED_CURRENCIES)[number]>;

export function formatCurrency(
  amount: number,
  currencyCode: CurrencyCode | string = 'PKR',
  options?: { compact?: boolean; showSign?: boolean }
): string {
  const meta = CURRENCY_MAP[currencyCode as CurrencyCode] ?? CURRENCY_MAP.PKR;
  const isNegative = amount < 0;
  const abs = Math.abs(Number.isFinite(amount) ? amount : 0);

  let formattedNumber: string;
  if (options?.compact && abs >= 1000) {
    const value = abs >= 1_000_000 ? `${(abs / 1_000_000).toFixed(1)}M` : `${(abs / 1000).toFixed(1)}k`;
    formattedNumber = value;
  } else {
    formattedNumber = abs.toLocaleString('en-US', {
      minimumFractionDigits: meta.decimals,
      maximumFractionDigits: meta.decimals,
    });
  }

  const sign = isNegative ? '-' : options?.showSign && abs > 0 ? '+' : '';
  const needsSpace = meta.symbol.length > 1 && !meta.symbol.endsWith('$');
  return `${sign}${meta.symbol}${needsSpace ? ' ' : ''}${formattedNumber}`;
}
