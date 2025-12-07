import { describe, it, expect } from 'vitest';
import { addMonthlyData, updateMonthlyData, validateMonthlyData, sortMonthlyData } from './monthlyDataManager';
import type { MonthlyCount } from '../types';

describe('회사 데이터 관리 - Phase 2.3 월별 직원 수 데이터 관리', () => {
  it('특정 년/월의 직원 수 추가', () => {
    // Given: 기존 월별 데이터
    const existingData: MonthlyCount[] = [
      { year: 2024, month: 1, total: 10, youth: 5 },
      { year: 2024, month: 2, total: 10, youth: 5 },
    ];

    // When: 새로운 월 데이터 추가
    const newData: MonthlyCount = { year: 2024, month: 3, total: 12, youth: 6 };
    const updatedData = addMonthlyData(existingData, newData);

    // Then: 데이터가 추가됨
    expect(updatedData).toHaveLength(3);
    expect(updatedData[2]).toEqual(newData);
  });

  it('기존 년/월의 직원 수 수정', () => {
    // Given: 기존 월별 데이터
    const existingData: MonthlyCount[] = [
      { year: 2024, month: 1, total: 10, youth: 5 },
      { year: 2024, month: 2, total: 10, youth: 5 },
    ];

    // When: 기존 월 데이터 수정
    const updated: MonthlyCount = { year: 2024, month: 1, total: 15, youth: 8 };
    const updatedData = updateMonthlyData(existingData, updated);

    // Then: 데이터가 수정됨
    expect(updatedData).toHaveLength(2);
    const janData = updatedData.find(d => d.year === 2024 && d.month === 1);
    expect(janData).toEqual(updated);
  });

  it('총 직원 수와 청년 직원 수 검증 (youth <= total)', () => {
    // Given: 유효한 데이터와 무효한 데이터
    const validData: MonthlyCount = { year: 2024, month: 1, total: 10, youth: 5 };
    const invalidData: MonthlyCount = { year: 2024, month: 1, total: 10, youth: 15 };

    // When & Then: 검증
    expect(validateMonthlyData(validData).isValid).toBe(true);
    expect(validateMonthlyData(invalidData).isValid).toBe(false);
    expect(validateMonthlyData(invalidData).errors).toContain(
      '청년 직원 수는 전체 직원 수보다 많을 수 없습니다.'
    );
  });

  it('월별 데이터 정렬 (년도/월 기준)', () => {
    // Given: 정렬되지 않은 데이터
    const unsortedData: MonthlyCount[] = [
      { year: 2024, month: 3, total: 12, youth: 6 },
      { year: 2023, month: 12, total: 10, youth: 5 },
      { year: 2024, month: 1, total: 11, youth: 5 },
      { year: 2024, month: 2, total: 11, youth: 6 },
    ];

    // When: 정렬
    const sortedData = sortMonthlyData(unsortedData);

    // Then: 년도/월 기준으로 정렬됨
    expect(sortedData[0]).toEqual({ year: 2023, month: 12, total: 10, youth: 5 });
    expect(sortedData[1]).toEqual({ year: 2024, month: 1, total: 11, youth: 5 });
    expect(sortedData[2]).toEqual({ year: 2024, month: 2, total: 11, youth: 6 });
    expect(sortedData[3]).toEqual({ year: 2024, month: 3, total: 12, youth: 6 });
  });
});
