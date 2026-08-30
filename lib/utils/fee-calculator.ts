import type { FeeCalculation } from '@/types';

/** Platform fee rate: 10% on every top-up */
export const PLATFORM_FEE_RATE = 0.10;

/** Minimum top-up amount in USD */
export const MIN_TOPUP_USD = 5;

/** Maximum top-up amount in USD */
export const MAX_TOPUP_USD = 10000;

/**
 * Calculate the full fee breakdown for a top-up.
 * User pays $X → platform takes 10% → remaining converted at live rate → PKR credited.
 */
export function calculateTopUpFee(
  amountUSD: number,
  rateUSDtoPKR: number
): FeeCalculation {
  const platformFee = parseFloat((amountUSD * PLATFORM_FEE_RATE).toFixed(2));
  const netAmount = parseFloat((amountUSD - platformFee).toFixed(2));
  const pkrCredited = parseFloat((netAmount * rateUSDtoPKR).toFixed(2));

  return {
    amountPaid: amountUSD,
    platformFee,
    netAmount,
    exchangeRate: rateUSDtoPKR,
    pkrCredited,
    feePercentage: PLATFORM_FEE_RATE,
  };
}

/**
 * Validate a top-up amount.
 * Returns null if valid, or an error message string.
 */
export function validateTopUpAmount(amountUSD: number): string | null {
  if (isNaN(amountUSD) || amountUSD <= 0) {
    return 'Please enter a valid amount.';
  }
  if (amountUSD < MIN_TOPUP_USD) {
    return `Minimum top-up is $${MIN_TOPUP_USD}.`;
  }
  if (amountUSD > MAX_TOPUP_USD) {
    return `Maximum top-up is $${MAX_TOPUP_USD.toLocaleString()}.`;
  }
  return null;
}

/**
 * Format a number as PKR currency (no decimal places).
 */
export function formatPKR(amount: number): string {
  return '₨' + new Intl.NumberFormat('en-PK', {
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format a number as USD currency.
 */
export function formatUSD(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}
