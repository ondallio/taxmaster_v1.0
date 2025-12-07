import type { MonthlyCount } from '../types';

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export function addMonthlyData(
  existingData: MonthlyCount[],
  newData: MonthlyCount
): MonthlyCount[] {
  return [...existingData, newData];
}

export function updateMonthlyData(
  existingData: MonthlyCount[],
  updatedData: MonthlyCount
): MonthlyCount[] {
  return existingData.map(data => {
    if (data.year === updatedData.year && data.month === updatedData.month) {
      return updatedData;
    }
    return data;
  });
}

export function validateMonthlyData(data: MonthlyCount): ValidationResult {
  const errors: string[] = [];

  if (data.youth > data.total) {
    errors.push('청년 직원 수는 전체 직원 수보다 많을 수 없습니다.');
  }

  if (data.total < 0) {
    errors.push('전체 직원 수는 0 이상이어야 합니다.');
  }

  if (data.youth < 0) {
    errors.push('청년 직원 수는 0 이상이어야 합니다.');
  }

  if (data.month < 1 || data.month > 12) {
    errors.push('월은 1에서 12 사이여야 합니다.');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

export function sortMonthlyData(data: MonthlyCount[]): MonthlyCount[] {
  return [...data].sort((a, b) => {
    // 먼저 연도로 정렬
    if (a.year !== b.year) {
      return a.year - b.year;
    }
    // 같은 연도면 월로 정렬
    return a.month - b.month;
  });
}
