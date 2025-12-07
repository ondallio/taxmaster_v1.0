import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useCompanies } from './useCompanies';
import * as supabaseCompanies from '../lib/supabaseCompanies';
import type { Company, MonthlyCount } from '../types';

// Supabase 함수 모킹
vi.mock('../lib/supabaseCompanies', () => ({
  getCompanies: vi.fn(),
  updateCompany: vi.fn(),
  upsertMonthlyData: vi.fn()
}));

describe('useCompanies 훅 - 낙관적 업데이트', () => {
  const mockCompanies: Company[] = [
    {
      id: 'company-1',
      name: '(주)테스트회사',
      businessNumber: '123-45-67890',
      ceoName: '김대표',
      industry: '제조업',
      size: 'small',
      location: 'capital',
      isExcluded: false,
      isForeignCeo: false,
      createdAt: '2024-01-01',
      ownerId: 'user-1',
      monthlyData: [
        { year: 2024, month: 1, total: 10, youth: 5 }
      ]
    }
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(supabaseCompanies.getCompanies).mockResolvedValue(mockCompanies);
  });

  it('월별 데이터 수정 시 즉시 UI 업데이트 (낙관적)', async () => {
    // Given: 회사 목록이 있는 상태
    const { result } = renderHook(() => useCompanies('user-1'));

    await act(async () => {
      await result.current.fetchCompanies();
    });

    expect(result.current.companies).toHaveLength(1);
    expect(result.current.companies[0].monthlyData).toHaveLength(1);

    // When: 월별 데이터 수정 (낙관적 업데이트)
    const newMonthlyData: MonthlyCount[] = [
      { year: 2024, month: 1, total: 10, youth: 5 },
      { year: 2024, month: 2, total: 15, youth: 8 }
    ];

    vi.mocked(supabaseCompanies.upsertMonthlyData).mockResolvedValue();

    await act(async () => {
      await result.current.updateMonthlyDataOptimistic('company-1', newMonthlyData);
    });

    // Then: UI가 즉시 업데이트됨
    expect(result.current.companies[0].monthlyData).toHaveLength(2);
    expect(result.current.companies[0].monthlyData[1]).toEqual({
      year: 2024,
      month: 2,
      total: 15,
      youth: 8
    });

    // And: Supabase 업데이트가 호출됨
    expect(supabaseCompanies.upsertMonthlyData).toHaveBeenCalledWith('company-1', newMonthlyData);
  });

  it('낙관적 업데이트 실패 시 이전 상태로 롤백', async () => {
    // Given: 회사 목록이 있는 상태
    const { result } = renderHook(() => useCompanies('user-1'));

    await act(async () => {
      await result.current.fetchCompanies();
    });

    const originalMonthlyData = result.current.companies[0].monthlyData;

    // When: 월별 데이터 수정이 실패함
    const newMonthlyData: MonthlyCount[] = [
      { year: 2024, month: 1, total: 10, youth: 5 },
      { year: 2024, month: 2, total: 15, youth: 8 }
    ];

    vi.mocked(supabaseCompanies.upsertMonthlyData).mockRejectedValue(
      new Error('네트워크 에러')
    );

    // Then: 에러가 발생하고
    try {
      await act(async () => {
        await result.current.updateMonthlyDataOptimistic('company-1', newMonthlyData);
      });
      throw new Error('에러가 발생해야 합니다');
    } catch (err: any) {
      expect(err.message).toBe('네트워크 에러');
    }

    // And: 이전 상태로 롤백됨
    expect(result.current.companies[0].monthlyData).toEqual(originalMonthlyData);
  });

  it('회사 정보 수정 시 즉시 UI 업데이트 (낙관적)', async () => {
    // Given: 회사 목록이 있는 상태
    const { result } = renderHook(() => useCompanies('user-1'));

    await act(async () => {
      await result.current.fetchCompanies();
    });

    expect(result.current.companies[0].name).toBe('(주)테스트회사');

    // When: 회사 정보 수정 (낙관적 업데이트)
    const updates = { name: '(주)수정된회사', industry: 'IT' };

    vi.mocked(supabaseCompanies.updateCompany).mockResolvedValue({
      ...mockCompanies[0],
      ...updates
    });

    await act(async () => {
      await result.current.updateCompanyOptimistic('company-1', updates);
    });

    // Then: UI가 즉시 업데이트됨
    expect(result.current.companies[0].name).toBe('(주)수정된회사');
    expect(result.current.companies[0].industry).toBe('IT');

    // And: Supabase 업데이트가 호출됨
    expect(supabaseCompanies.updateCompany).toHaveBeenCalledWith('company-1', updates);
  });
});
