import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getCompanies } from './supabaseCompanies';
import { supabase } from './supabase';

// Supabase 클라이언트 모킹
vi.mock('./supabase', () => ({
  supabase: {
    from: vi.fn()
  },
  isSupabaseConnected: vi.fn(() => true) // 연결된 상태로 모킹
}));

describe('에러 처리', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('네트워크 에러 시 사용자 피드백', async () => {
    // Given: 네트워크 에러가 발생하는 상황
    const mockSelect = vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        order: vi.fn().mockResolvedValue({
          data: null,
          error: { message: '네트워크 연결 실패', code: 'NETWORK_ERROR' }
        })
      })
    });

    const mockFrom = vi.fn().mockReturnValue({
      select: mockSelect
    });

    (supabase!.from as any) = mockFrom;

    // When: 회사 목록 조회 시도
    // Then: 명확한 에러 메시지를 반환함
    await expect(getCompanies('user-1')).rejects.toThrow('회사 목록 조회 실패: 네트워크 연결 실패');
  });

  it('Supabase 에러 시 한글 에러 메시지 반환', async () => {
    // Given: Supabase 에러
    const mockOrderResult = {
      data: null,
      error: { message: 'Invalid token', code: 'AUTH_ERROR' }
    };

    const mockQuery = {
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue(mockOrderResult)
    };

    const mockSelect = vi.fn().mockReturnValue(mockQuery);

    const mockFrom = vi.fn().mockReturnValue({
      select: mockSelect
    });

    (supabase!.from as any) = mockFrom;

    // When & Then: 에러가 발생하면 한글 메시지 포함
    await expect(getCompanies()).rejects.toThrow('회사 목록 조회 실패');
  });
});
