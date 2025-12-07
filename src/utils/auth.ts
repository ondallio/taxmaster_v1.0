import type { Company } from '../types';

export type UserRole = 'admin' | 'staff';

export interface User {
  id: string;
  name: string;
  password: string;
  role: UserRole;
  createdAt: string;
}

export interface LoginResult {
  success: boolean;
  user?: User;
  error?: string;
}

export function createUser(name: string, password: string, role: UserRole = 'staff'): User {
  if (!name || name.trim() === '') {
    throw new Error('이름은 필수입니다.');
  }

  if (password.length !== 6) {
    throw new Error('비밀번호는 6자리여야 합니다.');
  }

  const id = `user-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  const createdAt = new Date().toISOString().split('T')[0];

  return {
    id,
    name: name.trim(),
    password,
    role,
    createdAt
  };
}

export function validateLogin(
  name: string,
  password: string,
  users: User[]
): LoginResult {
  const user = users.find(u => u.name === name);

  if (!user) {
    return {
      success: false,
      error: '등록되지 않은 사용자입니다.'
    };
  }

  if (user.password !== password) {
    return {
      success: false,
      error: '비밀번호가 일치하지 않습니다.'
    };
  }

  return {
    success: true,
    user: {
      ...user,
      password: '' // 비밀번호는 반환하지 않음
    }
  };
}

// 사용자 삭제 (관리자만 가능)
export function deleteUser(
  userId: string,
  currentUser: User,
  users: User[]
): { success: boolean; error?: string; users?: User[] } {
  // 관리자 권한 확인
  if (currentUser.role !== 'admin') {
    return {
      success: false,
      error: '관리자만 사용자를 삭제할 수 있습니다.'
    };
  }

  // 자기 자신은 삭제 불가
  if (userId === currentUser.id) {
    return {
      success: false,
      error: '자기 자신은 삭제할 수 없습니다.'
    };
  }

  // 사용자 존재 확인
  const userExists = users.find(u => u.id === userId);
  if (!userExists) {
    return {
      success: false,
      error: '존재하지 않는 사용자입니다.'
    };
  }

  // 사용자 삭제
  const updatedUsers = users.filter(u => u.id !== userId);

  return {
    success: true,
    users: updatedUsers
  };
}

// 권한 확인
export function hasPermission(user: User, action: 'createUser' | 'deleteUser' | 'viewAllCompanies'): boolean {
  if (action === 'createUser' || action === 'deleteUser' || action === 'viewAllCompanies') {
    return user.role === 'admin';
  }
  return false;
}

// 사용자 권한에 따라 회사 목록 필터링
export function filterCompaniesByUser(user: User, companies: Company[]): Company[] {
  // admin은 모든 회사 조회 가능
  if (user.role === 'admin') {
    return companies;
  }

  // staff는 자신이 담당하는 회사만 조회 가능
  return companies.filter(company => company.ownerId === user.id);
}

// 회사 수정 권한 확인
export function canModifyCompany(user: User, company: Company): boolean {
  // admin은 모든 회사 수정 가능
  if (user.role === 'admin') {
    return true;
  }

  // staff는 자신이 담당하는 회사만 수정 가능
  return company.ownerId === user.id;
}

// 기본 사용자 목록
export const DEFAULT_USERS: User[] = [
  {
    id: 'user-1',
    name: '김관리',
    password: '123456',
    role: 'admin',
    createdAt: '2024-01-01'
  },
  {
    id: 'user-2',
    name: '이담당',
    password: '123456',
    role: 'staff',
    createdAt: '2024-01-01'
  },
  {
    id: 'user-3',
    name: '박담당',
    password: '123456',
    role: 'staff',
    createdAt: '2024-01-01'
  }
];
