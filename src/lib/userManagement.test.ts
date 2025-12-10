import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getUsers, createUser, updateUser, deleteUser } from './userManagement';
import { supabase } from './supabase';

vi.mock('./supabase', () => ({
  supabase: {
    from: vi.fn()
  },
  isSupabaseConnected: vi.fn(() => true) // Supabase 연결 상태로 모킹
}));

describe('사용자 관리', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getUsers', () => {
    it('admin 사용자는 모든 사용자 목록 조회 가능', async () => {
      // Given: admin 사용자
      const mockUsers = [
        { id: 'user-1', name: '김관리', role: 'admin', created_at: '2024-01-01' },
        { id: 'user-2', name: '이담당', role: 'staff', created_at: '2024-01-01' }
      ];

      const mockOrder = vi.fn().mockResolvedValue({
        data: mockUsers,
        error: null
      });

      const mockSelect = vi.fn().mockReturnValue({
        order: mockOrder
      });

      (supabase!.from as any).mockReturnValue({
        select: mockSelect
      });

      // When: 사용자 목록 조회
      const result = await getUsers();

      // Then: 모든 사용자 반환
      expect(result).toEqual(mockUsers);
      expect(supabase!.from).toHaveBeenCalledWith('users');
      expect(mockSelect).toHaveBeenCalledWith('id, name, role, created_at');
      expect(mockOrder).toHaveBeenCalledWith('created_at', { ascending: true });
    });

    it('조회 실패 시 에러 발생', async () => {
      // Given: Supabase 에러
      const mockSelect = vi.fn().mockReturnValue({
        order: vi.fn().mockResolvedValue({
          data: null,
          error: { message: 'Database error' }
        })
      });

      (supabase!.from as any).mockReturnValue({
        select: mockSelect
      });

      // When & Then: 에러 발생
      await expect(getUsers()).rejects.toThrow('사용자 목록 조회 실패');
    });
  });

  describe('createUser', () => {
    it('새로운 사용자 생성', async () => {
      // Given: 새 사용자 정보
      const newUser = {
        name: '최신입',
        password: '123456',
        role: 'staff' as const
      };

      const createdUser = {
        id: 'user-3',
        ...newUser,
        created_at: '2024-01-02'
      };

      const mockSelect = vi.fn().mockResolvedValue({
        data: [createdUser],
        error: null
      });

      const mockInsert = vi.fn().mockReturnValue({
        select: mockSelect
      });

      (supabase!.from as any).mockReturnValue({
        insert: mockInsert
      });

      // When: 사용자 생성
      const result = await createUser(newUser);

      // Then: 생성된 사용자 반환
      expect(result).toEqual(createdUser);
      expect(supabase!.from).toHaveBeenCalledWith('users');
      expect(mockInsert).toHaveBeenCalledWith([newUser]);
    });

    it('중복된 이름으로 생성 시 에러 발생', async () => {
      // Given: 중복된 이름
      const duplicateUser = {
        name: '김관리',
        password: '123456',
        role: 'staff' as const
      };

      const mockSelect = vi.fn().mockResolvedValue({
        data: null,
        error: { message: 'duplicate key', code: '23505' }
      });

      const mockInsert = vi.fn().mockReturnValue({
        select: mockSelect
      });

      (supabase!.from as any).mockReturnValue({
        insert: mockInsert
      });

      // When & Then: 에러 발생
      await expect(createUser(duplicateUser)).rejects.toThrow('이미 존재하는 사용자입니다');
    });

    it('필수 필드 검증 - 이름', async () => {
      // When & Then: 빈 이름으로 생성 시도
      await expect(createUser({
        name: '',
        password: '123456',
        role: 'staff'
      })).rejects.toThrow('이름은 필수입니다');
    });

    it('필수 필드 검증 - 비밀번호', async () => {
      // When & Then: 빈 비밀번호로 생성 시도
      await expect(createUser({
        name: '홍길동',
        password: '',
        role: 'staff'
      })).rejects.toThrow('비밀번호는 필수입니다');
    });

    it('비밀번호 길이 검증 - 6자리', async () => {
      // When & Then: 짧은 비밀번호로 생성 시도
      await expect(createUser({
        name: '홍길동',
        password: '12345',
        role: 'staff'
      })).rejects.toThrow('비밀번호는 6자리여야 합니다');
    });
  });

  describe('updateUser', () => {
    it('사용자 정보 수정', async () => {
      // Given: 수정할 정보
      const userId = 'user-2';
      const updates = {
        name: '이담당2',
        role: 'admin' as const
      };

      const mockSelect = vi.fn().mockResolvedValue({
        data: [{ id: userId, ...updates }],
        error: null
      });

      const mockEq = vi.fn().mockReturnValue({
        select: mockSelect
      });

      const mockUpdate = vi.fn().mockReturnValue({
        eq: mockEq
      });

      (supabase!.from as any).mockReturnValue({
        update: mockUpdate
      });

      // When: 사용자 정보 수정
      const result = await updateUser(userId, updates);

      // Then: 수정된 정보 반환
      expect(result).toEqual({ id: userId, ...updates });
      expect(mockUpdate).toHaveBeenCalledWith(updates);
      expect(mockEq).toHaveBeenCalledWith('id', userId);
    });

    it('비밀번호 변경', async () => {
      // Given: 새 비밀번호
      const userId = 'user-2';
      const updates = {
        password: '654321'
      };

      const mockSelect = vi.fn().mockResolvedValue({
        data: [{ id: userId, name: '이담당', role: 'staff', ...updates }],
        error: null
      });

      const mockEq = vi.fn().mockReturnValue({
        select: mockSelect
      });

      const mockUpdate = vi.fn().mockReturnValue({
        eq: mockEq
      });

      (supabase!.from as any).mockReturnValue({
        update: mockUpdate
      });

      // When: 비밀번호 수정
      const result = await updateUser(userId, updates);

      // Then: 수정 성공
      expect(result).toBeTruthy();
      expect(mockUpdate).toHaveBeenCalledWith(updates);
    });

    it('존재하지 않는 사용자 수정 시 에러', async () => {
      // Given: 존재하지 않는 사용자 ID
      const mockSelect = vi.fn().mockResolvedValue({
        data: [],
        error: null
      });

      const mockEq = vi.fn().mockReturnValue({
        select: mockSelect
      });

      const mockUpdate = vi.fn().mockReturnValue({
        eq: mockEq
      });

      (supabase!.from as any).mockReturnValue({
        update: mockUpdate
      });

      // When & Then: 에러 발생
      await expect(updateUser('invalid-id', { name: '테스트' }))
        .rejects.toThrow('사용자를 찾을 수 없습니다');
    });
  });

  describe('deleteUser', () => {
    it('사용자 삭제', async () => {
      // Given: 삭제할 사용자 ID
      const userId = 'user-3';
      const currentUserId = 'user-1';

      const mockEq = vi.fn().mockResolvedValue({
        error: null
      });

      const mockDelete = vi.fn().mockReturnValue({
        eq: mockEq
      });

      (supabase!.from as any).mockReturnValue({
        delete: mockDelete
      });

      // When: 사용자 삭제
      await deleteUser(userId, currentUserId);

      // Then: 삭제 성공
      expect(supabase!.from).toHaveBeenCalledWith('users');
      expect(mockDelete).toHaveBeenCalled();
      expect(mockEq).toHaveBeenCalledWith('id', userId);
    });

    it('자기 자신은 삭제 불가', async () => {
      // Given: 현재 사용자 ID와 삭제할 ID가 동일
      const userId = 'user-1';
      const currentUserId = 'user-1';

      // When & Then: 에러 발생
      await expect(deleteUser(userId, currentUserId))
        .rejects.toThrow('자기 자신은 삭제할 수 없습니다');
    });

    it('삭제 실패 시 에러 발생', async () => {
      // Given: Supabase 에러
      const mockEq = vi.fn().mockResolvedValue({
        error: { message: 'Foreign key constraint' }
      });

      const mockDelete = vi.fn().mockReturnValue({
        eq: mockEq
      });

      (supabase!.from as any).mockReturnValue({
        delete: mockDelete
      });

      // When & Then: 에러 발생
      await expect(deleteUser('user-2', 'user-1'))
        .rejects.toThrow('사용자 삭제 실패');
    });
  });
});
