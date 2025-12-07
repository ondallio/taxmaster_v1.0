import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getCompaniesWithFallback, getCompanyWithFallback } from './companiesWithFallback';
import * as supabaseCompanies from './supabaseCompanies';

// Supabase 함수 모킹
vi.mock('./supabaseCompanies', () => ({
  getCompanies: vi.fn(),
  getCompany: vi.fn()
}));

describe('폴백 함수', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('Supabase 정상 동작 시 실제 데이터 반환', async () => {
    // Given: Supabase가 정상 동작
    const mockData = [
      {
        id: 'real-1',
        name: '실제 회사',
        businessNumber: '111-11-11111',
        ceoName: '박대표',
        industry: '서비스업',
        size: 'small' as const,
        location: 'capital' as const,
        isExcluded: false,
        isForeignCeo: false,
        createdAt: '2024-01-01',
        ownerId: 'user-1',
        monthlyData: []
      }
    ];

    vi.mocked(supabaseCompanies.getCompanies).mockResolvedValue(mockData);

    // When: 회사 목록 조회
    const result = await getCompaniesWithFallback('user-1', false);

    // Then: 실제 데이터 반환
    expect(result).toEqual(mockData);
    expect(result[0].name).toBe('실제 회사');
  });

  it('Supabase 연결 실패 시 Mock 데이터로 폴백', async () => {
    // Given: Supabase 연결 실패
    vi.mocked(supabaseCompanies.getCompanies).mockRejectedValue(
      new Error('Connection failed')
    );

    // When: 회사 목록 조회
    const result = await getCompaniesWithFallback('user-1', false);

    // Then: Mock 데이터 반환
    expect(result).toBeDefined();
    expect(result.length).toBeGreaterThan(0);
    expect(result[0].id).toContain('mock');
  });

  it('useFallback=true 시 즉시 Mock 데이터 반환', async () => {
    // Given: useFallback 플래그가 true
    const mockGetCompanies = vi.mocked(supabaseCompanies.getCompanies);

    // When: 회사 목록 조회
    const result = await getCompaniesWithFallback('user-1', true);

    // Then: Supabase 호출 없이 Mock 데이터 반환
    expect(mockGetCompanies).not.toHaveBeenCalled();
    expect(result).toBeDefined();
    expect(result.length).toBeGreaterThan(0);
  });

  it('특정 회사 조회 시 폴백 동작', async () => {
    // Given: Supabase 연결 실패
    vi.mocked(supabaseCompanies.getCompany).mockRejectedValue(
      new Error('Connection failed')
    );

    // When: 특정 회사 조회
    const result = await getCompanyWithFallback('mock-company-1', false);

    // Then: Mock 데이터 반환
    expect(result).toBeDefined();
    expect(result?.id).toBe('mock-company-1');
  });
});
