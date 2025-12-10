import { describe, it, expect, beforeEach, vi } from 'vitest';
import { upsertMonthlyData } from './supabaseCompanies';
import { supabase } from './supabase';
import type { MonthlyCount } from '../types';

// Supabase 클라이언트 모킹
vi.mock('./supabase', () => ({
  supabase: {
    from: vi.fn()
  },
  isSupabaseConnected: vi.fn(() => true) // 연결된 상태로 모킹
}));

describe('Supabase 월별 데이터 동기화', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('회사의 월별 직원 수 데이터 저장', async () => {
    // Given: 회사 ID와 월별 데이터
    const companyId = 'company-123';
    const monthlyData: MonthlyCount[] = [
      { year: 2024, month: 1, total: 10, youth: 5 },
      { year: 2024, month: 2, total: 12, youth: 6 }
    ];

    const mockUpsert = vi.fn().mockResolvedValue({ error: null });
    const mockFrom = vi.fn().mockReturnValue({
      upsert: mockUpsert
    });

    (supabase!.from as any) = mockFrom;

    // When: 월별 데이터 저장
    await upsertMonthlyData(companyId, monthlyData);

    // Then: Supabase upsert 호출 확인
    expect(mockFrom).toHaveBeenCalledWith('monthly_data');
    expect(mockUpsert).toHaveBeenCalledWith(
      [
        {
          company_id: companyId,
          year: 2024,
          month: 1,
          total: 10,
          youth: 5
        },
        {
          company_id: companyId,
          year: 2024,
          month: 2,
          total: 12,
          youth: 6
        }
      ],
      { onConflict: 'company_id,year,month' }
    );
  });

  it('월별 데이터 수정 시 Supabase 업데이트', async () => {
    // Given: 기존 월별 데이터가 있는 회사에 수정된 데이터
    const companyId = 'company-123';
    const updatedData: MonthlyCount[] = [
      { year: 2024, month: 1, total: 15, youth: 8 } // 기존 데이터 수정
    ];

    const mockUpsert = vi.fn().mockResolvedValue({ error: null });
    const mockFrom = vi.fn().mockReturnValue({
      upsert: mockUpsert
    });

    (supabase!.from as any) = mockFrom;

    // When: 수정된 월별 데이터 저장
    await upsertMonthlyData(companyId, updatedData);

    // Then: upsert가 호출되어 기존 데이터가 업데이트됨
    expect(mockFrom).toHaveBeenCalledWith('monthly_data');
    expect(mockUpsert).toHaveBeenCalledWith(
      [
        {
          company_id: companyId,
          year: 2024,
          month: 1,
          total: 15,
          youth: 8
        }
      ],
      { onConflict: 'company_id,year,month' }
    );
  });
});
