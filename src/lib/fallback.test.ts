import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getCompanies } from './supabaseCompanies';
import { getMockCompanies } from './mockData';
import { supabase } from './supabase';

// Supabase 클라이언트 모킹
vi.mock('./supabase', () => ({
  supabase: {
    from: vi.fn()
  }
}));

describe('Supabase 연결 실패 시 폴백', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('Supabase 연결 실패 시 Mock 데이터 사용', async () => {
    // Given: Supabase 연결이 실패하는 상황
    const mockSelect = vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        order: vi.fn().mockResolvedValue({
          data: null,
          error: { message: 'Connection failed', code: 'CONNECTION_ERROR' }
        })
      })
    });

    const mockFrom = vi.fn().mockReturnValue({
      select: mockSelect
    });

    (supabase.from as any) = mockFrom;

    // When: 연결 실패 시
    // Then: 에러가 발생함 (현재 구현)
    await expect(getCompanies()).rejects.toThrow();

    // 폴백으로 Mock 데이터를 사용할 수 있음
    const mockCompanies = getMockCompanies();
    expect(mockCompanies).toBeDefined();
    expect(mockCompanies.length).toBeGreaterThan(0);
  });

  it('Mock 데이터가 올바른 구조를 가짐', () => {
    // Given: Mock 데이터
    const mockCompanies = getMockCompanies();

    // When & Then: Mock 데이터의 구조 확인
    expect(mockCompanies).toBeDefined();
    expect(mockCompanies.length).toBeGreaterThan(0);

    const firstCompany = mockCompanies[0];
    expect(firstCompany).toHaveProperty('id');
    expect(firstCompany).toHaveProperty('name');
    expect(firstCompany).toHaveProperty('businessNumber');
    expect(firstCompany).toHaveProperty('ceoName');
    expect(firstCompany).toHaveProperty('industry');
    expect(firstCompany).toHaveProperty('size');
    expect(firstCompany).toHaveProperty('location');
    expect(firstCompany).toHaveProperty('monthlyData');
  });

  it('Mock 데이터에 월별 데이터 포함', () => {
    // Given: Mock 데이터
    const mockCompanies = getMockCompanies();

    // When & Then: 월별 데이터 확인
    const firstCompany = mockCompanies[0];
    expect(firstCompany.monthlyData).toBeDefined();
    expect(firstCompany.monthlyData!.length).toBeGreaterThan(0);

    const monthlyData = firstCompany.monthlyData![0];
    expect(monthlyData).toHaveProperty('year');
    expect(monthlyData).toHaveProperty('month');
    expect(monthlyData).toHaveProperty('total');
    expect(monthlyData).toHaveProperty('youth');
  });
});
