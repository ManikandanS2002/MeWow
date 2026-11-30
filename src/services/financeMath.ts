import { Decimal } from "decimal.js";

export function calculatePMT(
  principalCents: number,
  annualInterestBps: number,
  termMonths: number
): number {
  if (principalCents <= 0 || termMonths <= 0) {
    return 0;
  }

  const principal = new Decimal(principalCents);
  const months = new Decimal(termMonths);

  if (annualInterestBps <= 0) {
    return principal
      .div(months)
      .toDecimalPlaces(0, Decimal.ROUND_HALF_UP)
      .toNumber();
  }

  const monthlyRate = new Decimal(annualInterestBps).div(10000).div(12);
  const factor = monthlyRate.plus(1).pow(termMonths);
  const numerator = principal.times(monthlyRate).times(factor);
  const denominator = factor.minus(1);

  return numerator
    .div(denominator)
    .toDecimalPlaces(0, Decimal.ROUND_HALF_UP)
    .toNumber();
}

export interface RepaymentSplit {
  interestPaidCents: number;
  principalPaidCents: number;
  nextRemainingCents: number;
}

export function splitPaymentInterestAndPrincipal(
  remainingCents: number,
  annualInterestBps: number,
  paymentCents: number
): RepaymentSplit {
  if (remainingCents <= 0 || paymentCents <= 0) {
    return {
      interestPaidCents: 0,
      principalPaidCents: 0,
      nextRemainingCents: Math.max(0, remainingCents),
    };
  }

  const monthlyRate = new Decimal(Math.max(0, annualInterestBps))
    .div(10000)
    .div(12);

  const accruedInterestCents = new Decimal(remainingCents)
    .times(monthlyRate)
    .toDecimalPlaces(0, Decimal.ROUND_HALF_UP)
    .toNumber();

  const interestPaidCents = Math.min(paymentCents, accruedInterestCents);
  const towardPrincipal = Math.max(0, paymentCents - interestPaidCents);
  const principalPaidCents = Math.min(remainingCents, towardPrincipal);
  const nextRemainingCents = Math.max(0, remainingCents - principalPaidCents);

  return {
    interestPaidCents,
    principalPaidCents,
    nextRemainingCents,
  };
}

export function formatCents(cents: number, currencySymbol = "$"): string {
  const value = new Decimal(cents).div(100).toFixed(2);
  return `${currencySymbol}${value}`;
}
