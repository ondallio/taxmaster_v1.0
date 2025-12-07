import type { CompanySize, LocationType, MonthlyCount, TaxCreditResult } from '../types';

export const CREDIT_RATES = {
  small: {
    capital: { youth: 14_500_000, general: 8_500_000 },
    non_capital: { youth: 15_500_000, general: 9_500_000 },
  },
  medium: {
    capital: { youth: 8_000_000, general: 4_500_000 },
    non_capital: { youth: 8_000_000, general: 4_500_000 },
  },
  large: {
    capital: { youth: 4_000_000, general: 0 },
    non_capital: { youth: 4_000_000, general: 0 },
  }
};

export function calculateAnnualAverage(
  monthlyData: MonthlyCount[],
  year: number
): { total: number; youth: number } {
  const yearData = monthlyData.filter(d => d.year === year);
  if (yearData.length === 0) return { total: 0, youth: 0 };

  const totalSum = yearData.reduce((sum, d) => sum + d.total, 0);
  const youthSum = yearData.reduce((sum, d) => sum + d.youth, 0);

  return {
    total: totalSum / yearData.length,
    youth: youthSum / yearData.length
  };
}

export function calculateTaxCredit(
  monthlyData: MonthlyCount[],
  targetYear: number,
  companySize: CompanySize,
  location: LocationType,
  isExcluded: boolean = false,
  isForeignCeo: boolean = false
): TaxCreditResult {
  const curr = calculateAnnualAverage(monthlyData, targetYear);
  const prev = calculateAnnualAverage(monthlyData, targetYear - 1);

  const totalIncrease = Math.max(0, curr.total - prev.total);
  const youthIncreaseRaw = Math.max(0, curr.youth - prev.youth);

  let realYouthIncrease = 0;
  let realGeneralIncrease = 0;

  if (totalIncrease > 0) {
    realYouthIncrease = Math.min(totalIncrease, youthIncreaseRaw);
    realGeneralIncrease = totalIncrease - realYouthIncrease;
  }

  // 공제 제외 조건 확인
  if (isExcluded || isForeignCeo) {
    return {
      year: targetYear,
      totalIncrease,
      youthIncrease: realYouthIncrease,
      generalIncrease: realGeneralIncrease,
      youthAmount: 0,
      generalAmount: 0,
      totalAmount: 0,
      isEligible: false,
      status: 'calculated'
    };
  }

  const rates = CREDIT_RATES[companySize][location];
  const youthAmount = Math.floor(realYouthIncrease * rates.youth);
  const generalAmount = Math.floor(realGeneralIncrease * rates.general);

  return {
    year: targetYear,
    totalIncrease,
    youthIncrease: realYouthIncrease,
    generalIncrease: realGeneralIncrease,
    youthAmount,
    generalAmount,
    totalAmount: youthAmount + generalAmount,
    isEligible: (youthAmount + generalAmount) > 0,
    status: 'calculated'
  };
}
