import { describe, it, expect } from 'vitest';
import { calculateTaxCredit, CREDIT_RATES } from './taxCalculator';
import type { MonthlyCount } from '../types';

describe('세금 공제 계산 - Phase 1.1 기본 세금 공제', () => {
  it('소기업/수도권/청년 직원 1명 증가 시 14,500,000원 공제 계산', () => {
    // Given: 전년도 대비 청년 직원 1명 증가
    const monthlyData: MonthlyCount[] = [
      // 2023년 평균: total=10, youth=5
      { year: 2023, month: 1, total: 10, youth: 5 },
      { year: 2023, month: 12, total: 10, youth: 5 },
      // 2024년 평균: total=11, youth=6 (청년 1명 증가, 전체 1명 증가)
      { year: 2024, month: 1, total: 11, youth: 6 },
      { year: 2024, month: 12, total: 11, youth: 6 },
    ];

    // When: 소기업/수도권 기준으로 2024년 세금 공제 계산
    const result = calculateTaxCredit(
      monthlyData,
      2024,
      'small',
      'capital',
      false,
      false
    );

    // Then: 청년 1명 증가 * 14,500,000원
    expect(result.youthIncrease).toBe(1);
    expect(result.generalIncrease).toBe(0);
    expect(result.youthAmount).toBe(14_500_000);
    expect(result.generalAmount).toBe(0);
    expect(result.totalAmount).toBe(14_500_000);
    expect(result.isEligible).toBe(true);
  });

  it('소기업/수도권/일반 직원 1명 증가 시 8,500,000원 공제 계산', () => {
    // Given: 전년도 대비 일반 직원 1명 증가 (청년 증가 없음)
    const monthlyData: MonthlyCount[] = [
      // 2023년 평균: total=10, youth=5
      { year: 2023, month: 1, total: 10, youth: 5 },
      { year: 2023, month: 12, total: 10, youth: 5 },
      // 2024년 평균: total=11, youth=5 (일반 직원 1명 증가, 청년 증가 없음)
      { year: 2024, month: 1, total: 11, youth: 5 },
      { year: 2024, month: 12, total: 11, youth: 5 },
    ];

    // When: 소기업/수도권 기준으로 2024년 세금 공제 계산
    const result = calculateTaxCredit(
      monthlyData,
      2024,
      'small',
      'capital',
      false,
      false
    );

    // Then: 일반 직원 1명 증가 * 8,500,000원
    expect(result.youthIncrease).toBe(0);
    expect(result.generalIncrease).toBe(1);
    expect(result.youthAmount).toBe(0);
    expect(result.generalAmount).toBe(8_500_000);
    expect(result.totalAmount).toBe(8_500_000);
    expect(result.isEligible).toBe(true);
  });

  it('소기업/비수도권/청년 직원 1명 증가 시 15,500,000원 공제 계산', () => {
    // Given: 전년도 대비 청년 직원 1명 증가
    const monthlyData: MonthlyCount[] = [
      { year: 2023, month: 1, total: 10, youth: 5 },
      { year: 2023, month: 12, total: 10, youth: 5 },
      { year: 2024, month: 1, total: 11, youth: 6 },
      { year: 2024, month: 12, total: 11, youth: 6 },
    ];

    // When: 소기업/비수도권 기준으로 2024년 세금 공제 계산
    const result = calculateTaxCredit(
      monthlyData,
      2024,
      'small',
      'non_capital',
      false,
      false
    );

    // Then: 청년 1명 증가 * 15,500,000원
    expect(result.youthIncrease).toBe(1);
    expect(result.generalIncrease).toBe(0);
    expect(result.youthAmount).toBe(15_500_000);
    expect(result.generalAmount).toBe(0);
    expect(result.totalAmount).toBe(15_500_000);
    expect(result.isEligible).toBe(true);
  });

  it('소기업/비수도권/일반 직원 1명 증가 시 9,500,000원 공제 계산', () => {
    // Given: 전년도 대비 일반 직원 1명 증가
    const monthlyData: MonthlyCount[] = [
      { year: 2023, month: 1, total: 10, youth: 5 },
      { year: 2023, month: 12, total: 10, youth: 5 },
      { year: 2024, month: 1, total: 11, youth: 5 },
      { year: 2024, month: 12, total: 11, youth: 5 },
    ];

    // When: 소기업/비수도권 기준으로 2024년 세금 공제 계산
    const result = calculateTaxCredit(
      monthlyData,
      2024,
      'small',
      'non_capital',
      false,
      false
    );

    // Then: 일반 직원 1명 증가 * 9,500,000원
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
      { year: 2023, month: 1, total: 50, youth: 10 },
      { year: 2023, month: 12, total: 50, youth: 10 },
      { year: 2024, month: 1, total: 51, youth: 11 },
      { year: 2024, month: 12, total: 51, youth: 11 },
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
      { year: 2023, month: 1, total: 50, youth: 10 },
      { year: 2023, month: 12, total: 50, youth: 10 },
      { year: 2024, month: 1, total: 51, youth: 10 },
      { year: 2024, month: 12, total: 51, youth: 10 },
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
      { year: 2023, month: 1, total: 50, youth: 10 },
      { year: 2023, month: 12, total: 50, youth: 10 },
      { year: 2024, month: 1, total: 51, youth: 11 },
      { year: 2024, month: 12, total: 51, youth: 11 },
    ];

    const resultCapital = calculateTaxCredit(
      monthlyData,
      2024,
      'medium',
      'capital',
      false,
      false
    );

    const resultNonCapital = calculateTaxCredit(
      monthlyData,
      2024,
      'medium',
      'non_capital',
      false,
      false
    );

    // 중견기업은 수도권/비수도권 공제액 동일
    expect(resultCapital.youthAmount).toBe(8_000_000);
    expect(resultNonCapital.youthAmount).toBe(8_000_000);
    expect(resultCapital.totalAmount).toBe(resultNonCapital.totalAmount);
  });
});

describe('세금 공제 계산 - Phase 1.3 대기업 세금 공제', () => {
  it('대기업/청년 직원 1명 증가 시 4,000,000원 공제 계산', () => {
    const monthlyData: MonthlyCount[] = [
      { year: 2023, month: 1, total: 100, youth: 20 },
      { year: 2023, month: 12, total: 100, youth: 20 },
      { year: 2024, month: 1, total: 101, youth: 21 },
      { year: 2024, month: 12, total: 101, youth: 21 },
    ];

    const result = calculateTaxCredit(
      monthlyData,
      2024,
      'large',
      'capital',
      false,
      false
    );

    expect(result.youthIncrease).toBe(1);
    expect(result.youthAmount).toBe(4_000_000);
    expect(result.totalAmount).toBe(4_000_000);
  });

  it('대기업/일반 직원 증가 시 공제 없음(0원) 확인', () => {
    const monthlyData: MonthlyCount[] = [
      { year: 2023, month: 1, total: 100, youth: 20 },
      { year: 2023, month: 12, total: 100, youth: 20 },
      { year: 2024, month: 1, total: 101, youth: 20 },
      { year: 2024, month: 12, total: 101, youth: 20 },
    ];

    const result = calculateTaxCredit(
      monthlyData,
      2024,
      'large',
      'capital',
      false,
      false
    );

    expect(result.generalIncrease).toBe(1);
    expect(result.generalAmount).toBe(0); // 대기업은 일반 직원 공제 없음
    expect(result.totalAmount).toBe(0);
  });

  it('대기업은 수도권/비수도권 구분 없음 확인', () => {
    const monthlyData: MonthlyCount[] = [
      { year: 2023, month: 1, total: 100, youth: 20 },
      { year: 2023, month: 12, total: 100, youth: 20 },
      { year: 2024, month: 1, total: 101, youth: 21 },
      { year: 2024, month: 12, total: 101, youth: 21 },
    ];

    const resultCapital = calculateTaxCredit(
      monthlyData,
      2024,
      'large',
      'capital',
      false,
      false
    );

    const resultNonCapital = calculateTaxCredit(
      monthlyData,
      2024,
      'large',
      'non_capital',
      false,
      false
    );

    // 대기업은 수도권/비수도권 공제액 동일
    expect(resultCapital.youthAmount).toBe(4_000_000);
    expect(resultNonCapital.youthAmount).toBe(4_000_000);
    expect(resultCapital.totalAmount).toBe(resultNonCapital.totalAmount);
  });
});

describe('세금 공제 계산 - Phase 1.4 직원 증가 수 계산', () => {
  it('전년도 대비 올해 직원 수 증가 계산 (양수만 증가로 인정)', () => {
    const monthlyData: MonthlyCount[] = [
      { year: 2023, month: 1, total: 10, youth: 5 },
      { year: 2023, month: 12, total: 10, youth: 5 },
      { year: 2024, month: 1, total: 13, youth: 7 },
      { year: 2024, month: 12, total: 13, youth: 7 },
    ];

    const result = calculateTaxCredit(
      monthlyData,
      2024,
      'small',
      'capital',
      false,
      false
    );

    // 2023: total=10, youth=5
    // 2024: total=13, youth=7
    // 증가: total=3, youth=2
    expect(result.totalIncrease).toBe(3);
    expect(result.youthIncrease).toBe(2);
    expect(result.generalIncrease).toBe(1); // 3 - 2 = 1
  });

  it('직원 수 감소 시 증가 수는 0으로 계산', () => {
    const monthlyData: MonthlyCount[] = [
      { year: 2023, month: 1, total: 10, youth: 5 },
      { year: 2023, month: 12, total: 10, youth: 5 },
      { year: 2024, month: 1, total: 8, youth: 4 },
      { year: 2024, month: 12, total: 8, youth: 4 },
    ];

    const result = calculateTaxCredit(
      monthlyData,
      2024,
      'small',
      'capital',
      false,
      false
    );

    // 직원 수 감소 시 증가는 0
    expect(result.totalIncrease).toBe(0);
    expect(result.youthIncrease).toBe(0);
    expect(result.generalIncrease).toBe(0);
    expect(result.totalAmount).toBe(0);
  });

  it('청년 직원 증가 수 별도 계산', () => {
    const monthlyData: MonthlyCount[] = [
      { year: 2023, month: 1, total: 10, youth: 5 },
      { year: 2023, month: 12, total: 10, youth: 5 },
      { year: 2024, month: 1, total: 15, youth: 10 },
      { year: 2024, month: 12, total: 15, youth: 10 },
    ];

    const result = calculateTaxCredit(
      monthlyData,
      2024,
      'small',
      'capital',
      false,
      false
    );

    // 전체 5명 증가, 청년 5명 증가
    expect(result.totalIncrease).toBe(5);
    expect(result.youthIncrease).toBe(5);
    expect(result.generalIncrease).toBe(0);
  });

  it('일반 직원 증가 수 = 전체 증가 - 청년 증가', () => {
    const monthlyData: MonthlyCount[] = [
      { year: 2023, month: 1, total: 10, youth: 5 },
      { year: 2023, month: 12, total: 10, youth: 5 },
      { year: 2024, month: 1, total: 20, youth: 8 },
      { year: 2024, month: 12, total: 20, youth: 8 },
    ];

    const result = calculateTaxCredit(
      monthlyData,
      2024,
      'small',
      'capital',
      false,
      false
    );

    // 전체 10명 증가, 청년 3명 증가 => 일반 7명 증가
    expect(result.totalIncrease).toBe(10);
    expect(result.youthIncrease).toBe(3);
    expect(result.generalIncrease).toBe(7);
  });
});

describe('세금 공제 계산 - Phase 1.5 공제 제외 조건', () => {
  it('소비성서비스업(isExcluded=true) 기업은 공제 대상 제외', () => {
    const monthlyData: MonthlyCount[] = [
      { year: 2023, month: 1, total: 10, youth: 5 },
      { year: 2023, month: 12, total: 10, youth: 5 },
      { year: 2024, month: 1, total: 15, youth: 10 },
      { year: 2024, month: 12, total: 15, youth: 10 },
    ];

    const result = calculateTaxCredit(
      monthlyData,
      2024,
      'small',
      'capital',
      true, // isExcluded = true
      false
    );

    // 공제 제외 대상이므로 공제액 0
    expect(result.totalAmount).toBe(0);
    expect(result.youthAmount).toBe(0);
    expect(result.generalAmount).toBe(0);
    expect(result.isEligible).toBe(false);
  });

  it('외국인 대표(isForeignCeo=true) 기업은 공제 대상 제외', () => {
    const monthlyData: MonthlyCount[] = [
      { year: 2023, month: 1, total: 10, youth: 5 },
      { year: 2023, month: 12, total: 10, youth: 5 },
      { year: 2024, month: 1, total: 15, youth: 10 },
      { year: 2024, month: 12, total: 15, youth: 10 },
    ];

    const result = calculateTaxCredit(
      monthlyData,
      2024,
      'small',
      'capital',
      false,
      true // isForeignCeo = true
    );

    // 공제 제외 대상이므로 공제액 0
    expect(result.totalAmount).toBe(0);
    expect(result.youthAmount).toBe(0);
    expect(result.generalAmount).toBe(0);
    expect(result.isEligible).toBe(false);
  });

  it('공제 제외 시 totalAmount = 0 확인', () => {
    const monthlyData: MonthlyCount[] = [
      { year: 2023, month: 1, total: 10, youth: 5 },
      { year: 2023, month: 12, total: 10, youth: 5 },
      { year: 2024, month: 1, total: 20, youth: 15 },
      { year: 2024, month: 12, total: 20, youth: 15 },
    ];

    // isExcluded와 isForeignCeo 둘 다 true
    const result = calculateTaxCredit(
      monthlyData,
      2024,
      'small',
      'non_capital',
      true,
      true
    );

    expect(result.totalAmount).toBe(0);
    expect(result.isEligible).toBe(false);
  });
});
