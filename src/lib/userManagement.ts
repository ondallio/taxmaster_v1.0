import { supabase, isSupabaseConnected } from './supabase';
import type { User } from '../types';

export interface CreateUserDto {
  name: string;
  password: string;
  role: 'admin' | 'staff';
}

export interface UpdateUserDto {
  name?: string;
  password?: string;
  role?: 'admin' | 'staff';
}

// 데모 모드용 Mock 사용자 데이터
let mockUsers: (User & { password: string })[] = [
  { id: 'user-1', name: '김관리', password: '123456', role: 'admin', created_at: '2024-01-01' },
  { id: 'user-2', name: '이담당', password: '123456', role: 'staff', created_at: '2024-01-02' },
  { id: 'user-3', name: '박담당', password: '123456', role: 'staff', created_at: '2024-01-03' },
];

// ID 생성 헬퍼
function generateId(): string {
  return 'user-' + Math.random().toString(36).substring(2, 11);
}

/**
 * 모든 사용자 목록 조회 (admin만 가능)
 */
export async function getUsers(): Promise<User[]> {
  // 데모 모드
  if (!isSupabaseConnected()) {
    return mockUsers.map(({ password, ...user }) => user);
  }

  const { data, error } = await supabase!
    .from('users')
    .select('id, name, role, created_at')
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error('사용자 목록 조회 실패: ' + error.message);
  }

  return data || [];
}

/**
 * 새로운 사용자 생성
 */
export async function createUser(userData: CreateUserDto): Promise<User> {
  // 필수 필드 검증
  if (!userData.name || userData.name.trim() === '') {
    throw new Error('이름은 필수입니다');
  }

  if (!userData.password || userData.password.trim() === '') {
    throw new Error('비밀번호는 필수입니다');
  }

  if (userData.password.length !== 6) {
    throw new Error('비밀번호는 6자리여야 합니다');
  }

  // 데모 모드
  if (!isSupabaseConnected()) {
    // 중복 이름 체크
    if (mockUsers.some(u => u.name === userData.name)) {
      throw new Error('이미 존재하는 사용자입니다');
    }

    const newUser = {
      id: generateId(),
      name: userData.name,
      password: userData.password,
      role: userData.role,
      created_at: new Date().toISOString()
    };
    mockUsers.push(newUser);
    
    const { password, ...userWithoutPassword } = newUser;
    console.log('📝 [데모 모드] 사용자 생성됨:', userWithoutPassword);
    return userWithoutPassword;
  }

  const { data, error } = await supabase!
    .from('users')
    .insert([userData])
    .select();

  if (error) {
    if (error.code === '23505') {
      throw new Error('이미 존재하는 사용자입니다');
    }
    throw new Error('사용자 생성 실패: ' + error.message);
  }

  if (!data || data.length === 0) {
    throw new Error('사용자 생성 실패');
  }

  return data[0];
}

/**
 * 사용자 정보 수정
 */
export async function updateUser(userId: string, updates: UpdateUserDto): Promise<User> {
  // 데모 모드
  if (!isSupabaseConnected()) {
    const userIndex = mockUsers.findIndex(u => u.id === userId);
    if (userIndex === -1) {
      throw new Error('사용자를 찾을 수 없습니다');
    }

    // 이름 변경 시 중복 체크
    if (updates.name && mockUsers.some(u => u.name === updates.name && u.id !== userId)) {
      throw new Error('이미 존재하는 이름입니다');
    }

    mockUsers[userIndex] = { ...mockUsers[userIndex], ...updates };
    const { password, ...userWithoutPassword } = mockUsers[userIndex];
    console.log('📝 [데모 모드] 사용자 수정됨:', userWithoutPassword);
    return userWithoutPassword;
  }

  const { data, error } = await supabase!
    .from('users')
    .update(updates)
    .eq('id', userId)
    .select();

  if (error) {
    throw new Error('사용자 수정 실패: ' + error.message);
  }

  if (!data || data.length === 0) {
    throw new Error('사용자를 찾을 수 없습니다');
  }

  return data[0];
}

/**
 * 사용자 삭제 (자기 자신은 삭제 불가)
 */
export async function deleteUser(userId: string, currentUserId: string): Promise<void> {
  if (userId === currentUserId) {
    throw new Error('자기 자신은 삭제할 수 없습니다');
  }

  // 데모 모드
  if (!isSupabaseConnected()) {
    const userIndex = mockUsers.findIndex(u => u.id === userId);
    if (userIndex === -1) {
      throw new Error('사용자를 찾을 수 없습니다');
    }

    const deletedUser = mockUsers.splice(userIndex, 1)[0];
    console.log('📝 [데모 모드] 사용자 삭제됨:', deletedUser.name);
    return;
  }

  const { error } = await supabase!
    .from('users')
    .delete()
    .eq('id', userId);

  if (error) {
    throw new Error('사용자 삭제 실패: ' + error.message);
  }
}

/**
 * 사용자 로그인 (이름과 비밀번호로 인증)
 */
export async function loginUser(name: string, password: string): Promise<User> {
  // 데모 모드
  if (!isSupabaseConnected()) {
    const user = mockUsers.find(u => u.name === name && u.password === password);
    if (!user) {
      throw new Error('이름 또는 비밀번호를 확인해주세요');
    }
    const { password: _, ...userWithoutPassword } = user;
    console.log('📝 [데모 모드] 로그인 성공:', userWithoutPassword);
    return userWithoutPassword;
  }

  const { data, error } = await supabase!
    .from('users')
    .select('id, name, role, created_at')
    .eq('name', name)
    .eq('password', password)
    .maybeSingle();

  if (error) {
    console.error('Login error:', error);
    throw new Error('이름 또는 비밀번호를 확인해주세요');
  }

  if (!data) {
    throw new Error('이름 또는 비밀번호를 확인해주세요');
  }

  return data;
}

/**
 * Mock 사용자 데이터 초기화 (테스트용)
 */
export function resetMockUsers(): void {
  mockUsers = [
    { id: 'user-1', name: '김관리', password: '123456', role: 'admin', created_at: '2024-01-01' },
    { id: 'user-2', name: '이담당', password: '123456', role: 'staff', created_at: '2024-01-02' },
    { id: 'user-3', name: '박담당', password: '123456', role: 'staff', created_at: '2024-01-03' },
  ];
}

/**
 * 현재 Mock 사용자 목록 가져오기 (테스트용)
 */
export function getMockUsers(): User[] {
  return mockUsers.map(({ password, ...user }) => user);
}
