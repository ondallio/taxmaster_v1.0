import { describe, it, expect } from 'vitest';
import { 
  calculateTaxCredit, 
  calculateMultiYearTaxCredit,
  calculateClawback,
  calculateAnnualAverage,
  calculateIncrease,
  analyzeTaxCredits,
  isYouthEligible,
  isRegularWorker,
  CREDIT_RATES,
  CREDIT_PERIODS
} from './taxCalculator';
import type { MonthlyCount } from '../types';

// 12개월 전체 데이터 생성 헬퍼
function generateFullYearData(year: number, total: number, youth: number): MonthlyCount[] {
  return Array.from({ length: 12 }, (_, i) => ({
    year,
    month: i + 1,
    total,
    youth
  }));
}

describe('세금 공제 계산 - Phase 1.1 기본 세금 공제', () => {
  it('소기업/수도권/청년 직원 1명 증가 시 14,500,000원 공제 계산', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 10, 5),
      ...generateFullYearData(2024, 11, 6),
    ];

    const result = calculateTaxCredit(
      monthlyData,
      2024,
      'small',
      'capital',
      false,
      false
    );

    expect(result.youthIncrease).toBe(1);
    expect(result.generalIncrease).toBe(0);
    expect(result.youthAmount).toBe(14_500_000);
    expect(result.generalAmount).toBe(0);
    expect(result.totalAmount).toBe(14_500_000);
    expect(result.isEligible).toBe(true);
    expect(result.creditYear).toBe(1);
  });

  it('소기업/수도권/일반 직원 1명 증가 시 8,500,000원 공제 계산', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 10, 5),
      ...generateFullYearData(2024, 11, 5),
    ];

    const result = calculateTaxCredit(
      monthlyData,
      2024,
      'small',
      'capital',
      false,
      false
    );

    expect(result.youthIncrease).toBe(0);
    expect(result.generalIncrease).toBe(1);
    expect(result.youthAmount).toBe(0);
    expect(result.generalAmount).toBe(8_500_000);
    expect(result.totalAmount).toBe(8_500_000);
    expect(result.isEligible).toBe(true);
  });

  it('소기업/비수도권/청년 직원 1명 증가 시 15,500,000원 공제 계산', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 10, 5),
      ...generateFullYearData(2024, 11, 6),
    ];

    const result = calculateTaxCredit(
      monthlyData,
      2024,
      'small',
      'non_capital',
      false,
      false
    );

    expect(result.youthIncrease).toBe(1);
    expect(result.generalIncrease).toBe(0);
    expect(result.youthAmount).toBe(15_500_000);
    expect(result.generalAmount).toBe(0);
    expect(result.totalAmount).toBe(15_500_000);
    expect(result.isEligible).toBe(true);
  });

  it('소기업/비수도권/일반 직원 1명 증가 시 9,500,000원 공제 계산', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 10, 5),
      ...generateFullYearData(2024, 11, 5),
    ];

    const result = calculateTaxCredit(
      monthlyData,
      2024,
      'small',
      'non_capital',
      false,
      false
    );

    expect(result.youthIncrease).toBe(0);
    expect(result.generalIncrease).toBe(1);
    expect(result.youthAmount).toBe(0);
    expect(result.generalAmount).toBe(9_500_000);
    expect(result.totalAmount).toBe(9_500_000);
    expect(result.isEligible).toBe(true);
  });
});

describe('세금 공제 계산 - Phase 1.2 중견기업 세금 공제', () => {
  it('중견기업/수도권/청년 직원 1명 증가 시 8,000,000원 공제 계산', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 50, 10),
      ...generateFullYearData(2024, 51, 11),
    ];

    const result = calculateTaxCredit(
      monthlyData,
      2024,
      'medium',
      'capital',
      false,
      false
    );

    expect(result.youthIncrease).toBe(1);
    expect(result.youthAmount).toBe(8_000_000);
    expect(result.totalAmount).toBe(8_000_000);
  });

  it('중견기업/수도권/일반 직원 1명 증가 시 4,500,000원 공제 계산', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 50, 10),
      ...generateFullYearData(2024, 51, 10),
    ];

    const result = calculateTaxCredit(
      monthlyData,
      2024,
      'medium',
      'capital',
      false,
      false
    );

    expect(result.generalIncrease).toBe(1);
    expect(result.generalAmount).toBe(4_500_000);
    expect(result.totalAmount).toBe(4_500_000);
  });

  it('중견기업/비수도권도 동일한 공제액 적용 확인', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 50, 10),
      ...generateFullYearData(2024, 51, 11),
    ];

    const resultCapital = calculateTaxCredit(monthlyData, 2024, 'medium', 'capital', false, false);
    const resultNonCapital = calculateTaxCredit(monthlyData, 2024, 'medium', 'non_capital', false, false);

    expect(resultCapital.youthAmount).toBe(8_000_000);
    expect(resultNonCapital.youthAmount).toBe(8_000_000);
    expect(resultCapital.totalAmount).toBe(resultNonCapital.totalAmount);
  });
});

describe('세금 공제 계산 - Phase 1.3 대기업 세금 공제', () => {
  it('대기업/청년 직원 1명 증가 시 4,000,000원 공제 계산', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 100, 20),
      ...generateFullYearData(2024, 101, 21),
    ];

    const result = calculateTaxCredit(monthlyData, 2024, 'large', 'capital', false, false);

    expect(result.youthIncrease).toBe(1);
    expect(result.youthAmount).toBe(4_000_000);
    expect(result.totalAmount).toBe(4_000_000);
  });

  it('대기업/일반 직원 증가 시 공제 없음(0원) 확인', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 100, 20),
      ...generateFullYearData(2024, 101, 20),
    ];

    const result = calculateTaxCredit(monthlyData, 2024, 'large', 'capital', false, false);

    expect(result.generalIncrease).toBe(1);
    expect(result.generalAmount).toBe(0);
    expect(result.totalAmount).toBe(0);
  });

  it('대기업은 수도권/비수도권 구분 없음 확인', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 100, 20),
      ...generateFullYearData(2024, 101, 21),
    ];

    const resultCapital = calculateTaxCredit(monthlyData, 2024, 'large', 'capital', false, false);
    const resultNonCapital = calculateTaxCredit(monthlyData, 2024, 'large', 'non_capital', false, false);

    expect(resultCapital.youthAmount).toBe(4_000_000);
    expect(resultNonCapital.youthAmount).toBe(4_000_000);
    expect(resultCapital.totalAmount).toBe(resultNonCapital.totalAmount);
  });
});

describe('세금 공제 계산 - Phase 1.4 직원 증가 수 계산', () => {
  it('전년도 대비 올해 직원 수 증가 계산 (양수만 증가로 인정)', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 10, 5),
      ...generateFullYearData(2024, 13, 7),
    ];

    const result = calculateTaxCredit(monthlyData, 2024, 'small', 'capital', false, false);

    expect(result.totalIncrease).toBe(3);
    expect(result.youthIncrease).toBe(2);
    expect(result.generalIncrease).toBe(1);
  });

  it('직원 수 감소 시 증가 수는 0으로 계산', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 10, 5),
      ...generateFullYearData(2024, 8, 4),
    ];

    const result = calculateTaxCredit(monthlyData, 2024, 'small', 'capital', false, false);

    expect(result.totalIncrease).toBe(0);
    expect(result.youthIncrease).toBe(0);
    expect(result.generalIncrease).toBe(0);
    expect(result.totalAmount).toBe(0);
  });

  it('청년 직원 증가 수 별도 계산', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 10, 5),
      ...generateFullYearData(2024, 15, 10),
    ];

    const result = calculateTaxCredit(monthlyData, 2024, 'small', 'capital', false, false);

    expect(result.totalIncrease).toBe(5);
    expect(result.youthIncrease).toBe(5);
    expect(result.generalIncrease).toBe(0);
  });

  it('일반 직원 증가 수 = 전체 증가 - 청년 증가', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 10, 5),
      ...generateFullYearData(2024, 20, 8),
    ];

    const result = calculateTaxCredit(monthlyData, 2024, 'small', 'capital', false, false);

    expect(result.totalIncrease).toBe(10);
    expect(result.youthIncrease).toBe(3);
    expect(result.generalIncrease).toBe(7);
  });
});

describe('세금 공제 계산 - Phase 1.5 공제 제외 조건', () => {
  it('소비성서비스업(isExcluded=true) 기업은 공제 대상 제외', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 10, 5),
      ...generateFullYearData(2024, 15, 10),
    ];

    const result = calculateTaxCredit(monthlyData, 2024, 'small', 'capital', true, false);

    expect(result.totalAmount).toBe(0);
    expect(result.youthAmount).toBe(0);
    expect(result.generalAmount).toBe(0);
    expect(result.isEligible).toBe(false);
  });

  it('외국인 대표(isForeignCeo=true) 기업은 공제 대상 제외', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 10, 5),
      ...generateFullYearData(2024, 15, 10),
    ];

    const result = calculateTaxCredit(monthlyData, 2024, 'small', 'capital', false, true);

    expect(result.totalAmount).toBe(0);
    expect(result.youthAmount).toBe(0);
    expect(result.generalAmount).toBe(0);
    expect(result.isEligible).toBe(false);
  });

  it('공제 제외 시 totalAmount = 0 확인', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 10, 5),
      ...generateFullYearData(2024, 20, 15),
    ];

    const result = calculateTaxCredit(monthlyData, 2024, 'small', 'non_capital', true, true);

    expect(result.totalAmount).toBe(0);
    expect(result.isEligible).toBe(false);
  });
});

describe('세금 공제 계산 - 다년간 공제 (NEW)', () => {
  it('중소기업 청년등 3년간 공제 계산', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 10, 5),
      ...generateFullYearData(2024, 11, 6),
    ];

    const result = calculateMultiYearTaxCredit(
      monthlyData, 2024, 'small', 'capital', false, false
    );

    expect(result.baseYear).toBe(2024);
    expect(result.creditPeriod).toBe(3); // 청년등이므로 3년
    expect(result.results.length).toBe(3);
    
    // 1년차
    expect(result.results[0].creditYear).toBe(1);
    expect(result.results[0].youthAmount).toBe(14_500_000);
    
    // 2년차
    expect(result.results[1].creditYear).toBe(2);
    expect(result.results[1].youthAmount).toBe(14_500_000);
    
    // 3년차
    expect(result.results[2].creditYear).toBe(3);
    expect(result.results[2].youthAmount).toBe(14_500_000);

    // 총 공제액
    expect(result.totalCreditAmount).toBe(14_500_000 * 3);
  });

  it('중소기업 일반직원 2년간 공제 계산', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 10, 5),
      ...generateFullYearData(2024, 11, 5), // 일반직원만 1명 증가
    ];

    const result = calculateMultiYearTaxCredit(
      monthlyData, 2024, 'small', 'capital', false, false
    );

    expect(result.creditPeriod).toBe(2); // 일반직원이므로 2년
    expect(result.results.length).toBe(2);
    
    // 1년차
    expect(result.results[0].generalAmount).toBe(8_500_000);
    
    // 2년차
    expect(result.results[1].generalAmount).toBe(8_500_000);

    // 총 공제액
    expect(result.totalCreditAmount).toBe(8_500_000 * 2);
  });

  it('중견기업/대기업은 청년등도 2년간 공제', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 50, 10),
      ...generateFullYearData(2024, 51, 11),
    ];

    const mediumResult = calculateMultiYearTaxCredit(
      monthlyData, 2024, 'medium', 'capital', false, false
    );
    const largeResult = calculateMultiYearTaxCredit(
      monthlyData, 2024, 'large', 'capital', false, false
    );

    expect(mediumResult.creditPeriod).toBe(2);
    expect(largeResult.creditPeriod).toBe(2);
  });

  it('청년등과 일반직원 혼합 증가 시 각각 다른 기간 적용', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 10, 5),
      ...generateFullYearData(2024, 12, 6), // 청년 1명, 일반 1명 증가
    ];

    const result = calculateMultiYearTaxCredit(
      monthlyData, 2024, 'small', 'capital', false, false
    );

    expect(result.creditPeriod).toBe(3); // 청년등이 있으므로 최대 3년
    
    // 3년차에는 청년등만 공제 (일반은 2년까지만)
    expect(result.results[2].youthAmount).toBe(14_500_000);
    expect(result.results[2].generalAmount).toBe(0);
  });
});

describe('세금 공제 계산 - 사후관리/추징 (NEW)', () => {
  it('상시근로자 감소 시 추징액 계산', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 10, 5),
      ...generateFullYearData(2024, 11, 6),  // 1명 증가
      ...generateFullYearData(2025, 10, 5),  // 다시 감소
    ];

    const creditResult = calculateMultiYearTaxCredit(
      monthlyData, 2024, 'small', 'capital', false, false
    );

    const clawbacks = calculateClawback(
      monthlyData, creditResult, 'small', 'capital'
    );

    expect(clawbacks.length).toBeGreaterThan(0);
    expect(clawbacks[0].decreaseCount).toBe(1);
    expect(clawbacks[0].clawbackAmount).toBeGreaterThan(0);
  });

  it('상시근로자 유지 시 추징 없음', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 10, 5),
      ...generateFullYearData(2024, 11, 6),
      ...generateFullYearData(2025, 11, 6),  // 유지
      ...generateFullYearData(2026, 12, 7),  // 추가 증가
    ];

    const creditResult = calculateMultiYearTaxCredit(
      monthlyData, 2024, 'small', 'capital', false, false
    );

    const clawbacks = calculateClawback(
      monthlyData, creditResult, 'small', 'capital'
    );

    expect(clawbacks.length).toBe(0);
  });
});

describe('세금 공제 계산 - 월평균 계산 (수정됨)', () => {
  it('12개월 전체 데이터로 정확한 평균 계산', () => {
    const monthlyData: MonthlyCount[] = generateFullYearData(2024, 10, 5);
    
    const avg = calculateAnnualAverage(monthlyData, 2024);
    
    expect(avg.total).toBe(10);
    expect(avg.youth).toBe(5);
    expect(avg.monthCount).toBe(12);
    expect(avg.dataMonths).toBe(12);
  });

  it('일부 월만 있는 경우에도 12개월 기준으로 계산', () => {
    // 6개월만 데이터 있음
    const monthlyData: MonthlyCount[] = [
      { year: 2024, month: 1, total: 10, youth: 5 },
      { year: 2024, month: 2, total: 10, youth: 5 },
      { year: 2024, month: 3, total: 10, youth: 5 },
      { year: 2024, month: 4, total: 10, youth: 5 },
      { year: 2024, month: 5, total: 10, youth: 5 },
      { year: 2024, month: 6, total: 10, youth: 5 },
    ];
    
    const avg = calculateAnnualAverage(monthlyData, 2024, 12);
    
    // 60 / 12 = 5 (12개월 기준)
    expect(avg.total).toBe(5);
    expect(avg.youth).toBe(2.5);
    expect(avg.dataMonths).toBe(6);
  });

  it('신규사업(사업월수 6개월)인 경우 해당 월수로 계산', () => {
    const monthlyData: MonthlyCount[] = [
      { year: 2024, month: 7, total: 10, youth: 5 },
      { year: 2024, month: 8, total: 10, youth: 5 },
      { year: 2024, month: 9, total: 10, youth: 5 },
      { year: 2024, month: 10, total: 10, youth: 5 },
      { year: 2024, month: 11, total: 10, youth: 5 },
      { year: 2024, month: 12, total: 10, youth: 5 },
    ];
    
    const avg = calculateAnnualAverage(monthlyData, 2024, 6); // 사업월수 6개월
    
    expect(avg.total).toBe(10);
    expect(avg.youth).toBe(5);
    expect(avg.monthCount).toBe(6);
  });
});

describe('세금 공제 계산 - 청년 증가 vs 전체 감소 (수정됨)', () => {
  it('청년은 증가했지만 전체가 감소한 경우 공제 불가', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 10, 5),
      ...generateFullYearData(2024, 9, 7),  // 전체 -1, 청년 +2
    ];

    const result = calculateTaxCredit(monthlyData, 2024, 'small', 'capital', false, false);

    // 전체가 감소했으므로 공제 불가
    expect(result.totalIncrease).toBe(0);
    expect(result.youthIncrease).toBe(0);
    expect(result.totalAmount).toBe(0);
    expect(result.isEligible).toBe(false);
  });

  it('전체가 증가하고 청년이 감소한 경우 일반직원만 공제', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 10, 5),
      ...generateFullYearData(2024, 12, 4),  // 전체 +2, 청년 -1
    ];

    const result = calculateTaxCredit(monthlyData, 2024, 'small', 'capital', false, false);

    expect(result.totalIncrease).toBe(2);
    expect(result.youthIncrease).toBe(0); // 청년 감소했으므로 0
    expect(result.generalIncrease).toBe(2);
  });
});

describe('세금 공제 계산 - 종합 분석 (NEW)', () => {
  it('전체 기간 분석 및 경고 메시지', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2022, 10, 5),
      ...generateFullYearData(2023, 11, 6),
      ...generateFullYearData(2024, 12, 7),
    ];

    const analysis = analyzeTaxCredits(
      monthlyData, 'small', 'capital', false, false, false
    );

    expect(analysis.credits.length).toBe(2); // 2023년, 2024년 증가
    expect(analysis.netCreditAmount).toBeGreaterThan(0);
  });

  it('사회보험료 세액공제 중복 경고', () => {
    const monthlyData: MonthlyCount[] = [
      ...generateFullYearData(2023, 10, 5),
      ...generateFullYearData(2024, 11, 6),
    ];

    const analysis = analyzeTaxCredits(
      monthlyData, 'small', 'capital', false, false, true // 사회보험료 공제 적용 중
    );

    expect(analysis.warnings.some(w => w.includes('사회보험료'))).toBe(true);
  });

  it('불완전한 데이터에 대한 경고', () => {
    const monthlyData: MonthlyCount[] = [
      { year: 2023, month: 1, total: 10, youth: 5 },
      { year: 2023, month: 6, total: 10, youth: 5 },
      { year: 2024, month: 1, total: 11, youth: 6 },
      { year: 2024, month: 6, total: 11, youth: 6 },
    ];

    const analysis = analyzeTaxCredits(
      monthlyData, 'small', 'capital', false, false, false
    );

    expect(analysis.warnings.some(w => w.includes('개월'))).toBe(true);
  });
});

describe('보조 함수 - 청년등 연령 검증', () => {
  it('만 29세 이하는 청년으로 인정', () => {
    const birthDate = new Date(1995, 5, 15);
    const referenceDate = new Date(2024, 11, 31);
    
    expect(isYouthEligible(birthDate, referenceDate)).toBe(true);
  });

  it('만 30세 이상은 청년 아님', () => {
    const birthDate = new Date(1993, 5, 15);
    const referenceDate = new Date(2024, 11, 31);
    
    expect(isYouthEligible(birthDate, referenceDate)).toBe(false);
  });

  it('군복무 기간 가산 (최대 6년)', () => {
    const birthDate = new Date(1990, 5, 15); // 만 34세
    const referenceDate = new Date(2024, 11, 31);
    
    // 군복무 72개월(6년) 가산 시 29+6=35세까지 인정
    expect(isYouthEligible(birthDate, referenceDate, 72)).toBe(true);
    
    // 만 35세 초과는 군복무 가산해도 불인정
    const birthDateOld = new Date(1988, 5, 15); // 만 36세
    expect(isYouthEligible(birthDateOld, referenceDate, 72)).toBe(false);
  });
});

describe('보조 함수 - 상시근로자 해당 여부', () => {
  it('정규 근로자는 상시근로자로 인정', () => {
    const result = isRegularWorker(24, 40, false, false, false);
    expect(result.eligible).toBe(true);
  });

  it('근로계약기간 1년 미만은 제외', () => {
    const result = isRegularWorker(6, 40, false, false, false);
    expect(result.eligible).toBe(false);
    expect(result.reason).toContain('1년 미만');
  });

  it('단시간근로자(주 15시간 미만)는 제외', () => {
    const result = isRegularWorker(24, 10, false, false, false);
    expect(result.eligible).toBe(false);
    expect(result.reason).toContain('단시간');
  });

  it('임원은 제외', () => {
    const result = isRegularWorker(24, 40, true, false, false);
    expect(result.eligible).toBe(false);
    expect(result.reason).toContain('임원');
  });

  it('최대주주/특수관계인은 제외', () => {
    const result = isRegularWorker(24, 40, false, true, false);
    expect(result.eligible).toBe(false);
    expect(result.reason).toContain('주주');
  });

  it('일용근로자는 제외', () => {
    const result = isRegularWorker(24, 40, false, false, true);
    expect(result.eligible).toBe(false);
    expect(result.reason).toContain('일용');
  });
});
