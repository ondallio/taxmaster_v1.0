import { supabase } from './supabase';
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

/**
 * 모든 사용자 목록 조회 (admin만 가능)
 */
export async function getUsers(): Promise<User[]> {
  const { data, error } = await supabase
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

  const { data, error } = await supabase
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
  const { data, error } = await supabase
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

  const { error } = await supabase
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
  if (!supabase) {
    throw new Error('Supabase가 연결되지 않았습니다');
  }

  const { data, error } = await supabase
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
