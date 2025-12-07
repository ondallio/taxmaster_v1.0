import { describe, it, expect } from 'vitest';
import { validateLogin, createUser, deleteUser, hasPermission, filterCompaniesByUser, canModifyCompany } from './auth';
import type { Company } from '../types';

describe('사용자 인증 - 간단한 로그인', () => {
  it('한글 이름과 6자리 비밀번호로 로그인 가능', () => {
    // Given: 유효한 사용자
    const user = createUser('김철수', '123456');

    // When: 로그인 검증
    const result = validateLogin('김철수', '123456', [user]);

    // Then: 로그인 성공
    expect(result.success).toBe(true);
    expect(result.user).toBeDefined();
    expect(result.user?.name).toBe('김철수');
  });

  it('비밀번호가 틀리면 로그인 실패', () => {
    // Given: 유효한 사용자
    const user = createUser('김철수', '123456');

    // When: 잘못된 비밀번호로 로그인
    const result = validateLogin('김철수', '999999', [user]);

    // Then: 로그인 실패
    expect(result.success).toBe(false);
    expect(result.error).toBe('비밀번호가 일치하지 않습니다.');
  });

  it('존재하지 않는 사용자는 로그인 실패', () => {
    // Given: 빈 사용자 목록
    const users = [createUser('김철수', '123456')];

    // When: 존재하지 않는 이름으로 로그인
    const result = validateLogin('박영희', '123456', users);

    // Then: 로그인 실패
    expect(result.success).toBe(false);
    expect(result.error).toBe('등록되지 않은 사용자입니다.');
  });

  it('비밀번호는 6자리여야 함', () => {
    // When & Then: 6자리가 아닌 비밀번호
    expect(() => createUser('김철수', '12345')).toThrow('비밀번호는 6자리여야 합니다.');
    expect(() => createUser('김철수', '1234567')).toThrow('비밀번호는 6자리여야 합니다.');
  });

  it('이름은 필수', () => {
    // When & Then: 빈 이름
    expect(() => createUser('', '123456')).toThrow('이름은 필수입니다.');
  });
});

describe('사용자 역할 및 권한 관리', () => {
  it('관리자(admin)는 사용자 삭제 가능', () => {
    // Given: 관리자와 일반 사용자
    const admin = createUser('관리자', '123456', 'admin');
    const staff = createUser('일반직원', '123456', 'staff');
    const users = [admin, staff];

    // When: 관리자가 일반 사용자 삭제
    const result = deleteUser(staff.id, admin, users);

    // Then: 삭제 성공
    expect(result.success).toBe(true);
    expect(result.users).toHaveLength(1);
    expect(result.users?.[0].id).toBe(admin.id);
  });

  it('일반 직원(staff)은 사용자 삭제 불가', () => {
    // Given: 일반 직원 2명
    const staff1 = createUser('직원1', '123456', 'staff');
    const staff2 = createUser('직원2', '123456', 'staff');
    const users = [staff1, staff2];

    // When: 일반 직원이 다른 사용자 삭제 시도
    const result = deleteUser(staff2.id, staff1, users);

    // Then: 삭제 실패
    expect(result.success).toBe(false);
    expect(result.error).toBe('관리자만 사용자를 삭제할 수 있습니다.');
  });

  it('자기 자신은 삭제 불가', () => {
    // Given: 관리자
    const admin = createUser('관리자', '123456', 'admin');
    const users = [admin];

    // When: 관리자가 자기 자신 삭제 시도
    const result = deleteUser(admin.id, admin, users);

    // Then: 삭제 실패
    expect(result.success).toBe(false);
    expect(result.error).toBe('자기 자신은 삭제할 수 없습니다.');
  });

  it('존재하지 않는 사용자 삭제 시도 시 에러', () => {
    // Given: 관리자
    const admin = createUser('관리자', '123456', 'admin');
    const users = [admin];

    // When: 존재하지 않는 사용자 삭제 시도
    const result = deleteUser('non-existent-id', admin, users);

    // Then: 실패
    expect(result.success).toBe(false);
    expect(result.error).toBe('존재하지 않는 사용자입니다.');
  });

  it('관리자는 사용자 생성 권한 있음', () => {
    const admin = createUser('관리자', '123456', 'admin');
    expect(hasPermission(admin, 'createUser')).toBe(true);
    expect(hasPermission(admin, 'deleteUser')).toBe(true);
    expect(hasPermission(admin, 'viewAllCompanies')).toBe(true);
  });

  it('일반 직원은 사용자 생성 권한 없음', () => {
    const staff = createUser('직원', '123456', 'staff');
    expect(hasPermission(staff, 'createUser')).toBe(false);
    expect(hasPermission(staff, 'deleteUser')).toBe(false);
    expect(hasPermission(staff, 'viewAllCompanies')).toBe(false);
  });

  it('사용자 생성 시 기본 역할은 staff', () => {
    const user = createUser('직원', '123456');
    expect(user.role).toBe('staff');
  });

  it('사용자 생성 시 역할 지정 가능', () => {
    const admin = createUser('관리자', '123456', 'admin');
    expect(admin.role).toBe('admin');
  });
});

describe('회사 조회 권한', () => {
  it('admin 사용자는 모든 회사 조회 가능', () => {
    const admin = createUser('관리자', '123456', 'admin');
    expect(hasPermission(admin, 'viewAllCompanies')).toBe(true);
  });

  it('staff 사용자는 자신이 담당하는 회사만 조회 가능 (ownerId 확인)', () => {
    // Given: staff 사용자와 여러 회사
    const staff = createUser('직원1', '123456', 'staff');
    const companies: Company[] = [
      {
        id: 'company-1',
        name: '회사A',
        businessNumber: '123-45-67890',
        ceoName: '김대표',
        industry: '제조업',
        size: 'small',
        location: 'capital',
        isExcluded: false,
        isForeignCeo: false,
        createdAt: '2024-01-01',
        ownerId: staff.id
      },
      {
        id: 'company-2',
        name: '회사B',
        businessNumber: '123-45-67891',
        ceoName: '이대표',
        industry: '서비스업',
        size: 'medium',
        location: 'non_capital',
        isExcluded: false,
        isForeignCeo: false,
        createdAt: '2024-01-01',
        ownerId: 'other-user-id'
      },
      {
        id: 'company-3',
        name: '회사C',
        businessNumber: '123-45-67892',
        ceoName: '박대표',
        industry: 'IT',
        size: 'large',
        location: 'capital',
        isExcluded: false,
        isForeignCeo: false,
        createdAt: '2024-01-01',
        ownerId: staff.id
      }
    ];

    // When: staff 사용자로 회사 목록 필터링
    const filteredCompanies = filterCompaniesByUser(staff, companies);

    // Then: 자신이 담당하는 회사만 조회됨
    expect(filteredCompanies).toHaveLength(2);
    expect(filteredCompanies[0].id).toBe('company-1');
    expect(filteredCompanies[1].id).toBe('company-3');
    expect(filteredCompanies.every(c => c.ownerId === staff.id)).toBe(true);
  });

  it('admin 사용자는 filterCompaniesByUser로 모든 회사 조회 가능', () => {
    // Given: admin 사용자와 여러 회사
    const admin = createUser('관리자', '123456', 'admin');
    const companies: Company[] = [
      {
        id: 'company-1',
        name: '회사A',
        businessNumber: '123-45-67890',
        ceoName: '김대표',
        industry: '제조업',
        size: 'small',
        location: 'capital',
        isExcluded: false,
        isForeignCeo: false,
        createdAt: '2024-01-01',
        ownerId: 'user-1'
      },
      {
        id: 'company-2',
        name: '회사B',
        businessNumber: '123-45-67891',
        ceoName: '이대표',
        industry: '서비스업',
        size: 'medium',
        location: 'non_capital',
        isExcluded: false,
        isForeignCeo: false,
        createdAt: '2024-01-01',
        ownerId: 'user-2'
      },
      {
        id: 'company-3',
        name: '회사C',
        businessNumber: '123-45-67892',
        ceoName: '박대표',
        industry: 'IT',
        size: 'large',
        location: 'capital',
        isExcluded: false,
        isForeignCeo: false,
        createdAt: '2024-01-01',
        ownerId: 'user-3'
      }
    ];

    // When: admin 사용자로 회사 목록 필터링
    const filteredCompanies = filterCompaniesByUser(admin, companies);

    // Then: 모든 회사가 조회됨
    expect(filteredCompanies).toHaveLength(3);
    expect(filteredCompanies).toEqual(companies);
  });

  it('staff 사용자는 자신이 담당하는 회사만 수정 가능', () => {
    // Given: staff 사용자
    const staff = createUser('직원1', '123456', 'staff');

    const ownCompany: Company = {
      id: 'company-1',
      name: '내 회사',
      businessNumber: '123-45-67890',
      ceoName: '김대표',
      industry: '제조업',
      size: 'small',
      location: 'capital',
      isExcluded: false,
      isForeignCeo: false,
      createdAt: '2024-01-01',
      ownerId: staff.id
    };

    const otherCompany: Company = {
      id: 'company-2',
      name: '다른 회사',
      businessNumber: '123-45-67891',
      ceoName: '이대표',
      industry: '서비스업',
      size: 'medium',
      location: 'non_capital',
      isExcluded: false,
      isForeignCeo: false,
      createdAt: '2024-01-01',
      ownerId: 'other-user-id'
    };

    // When & Then: 자신의 회사는 수정 가능
    expect(canModifyCompany(staff, ownCompany)).toBe(true);

    // When & Then: 다른 사람의 회사는 수정 불가
    expect(canModifyCompany(staff, otherCompany)).toBe(false);
  });

  it('admin 사용자는 모든 회사 수정 가능', () => {
    // Given: admin 사용자
    const admin = createUser('관리자', '123456', 'admin');

    const company1: Company = {
      id: 'company-1',
      name: '회사1',
      businessNumber: '123-45-67890',
      ceoName: '김대표',
      industry: '제조업',
      size: 'small',
      location: 'capital',
      isExcluded: false,
      isForeignCeo: false,
      createdAt: '2024-01-01',
      ownerId: 'user-1'
    };

    const company2: Company = {
      id: 'company-2',
      name: '회사2',
      businessNumber: '123-45-67891',
      ceoName: '이대표',
      industry: '서비스업',
      size: 'medium',
      location: 'non_capital',
      isExcluded: false,
      isForeignCeo: false,
      createdAt: '2024-01-01',
      ownerId: 'user-2'
    };

    // When & Then: admin은 모든 회사 수정 가능
    expect(canModifyCompany(admin, company1)).toBe(true);
    expect(canModifyCompany(admin, company2)).toBe(true);
  });
});
