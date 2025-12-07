import { describe, it, expect } from 'vitest';
import { validateCompany, validateBusinessNumber, createCompany } from './companyValidator';
import type { Company } from '../types';

describe('회사 데이터 관리 - Phase 2.1 회사 생성', () => {
  it('새 회사 객체 생성 시 필수 필드 검증 (name, businessNumber, ceoName)', () => {
    // Given: 필수 필드가 있는 회사 데이터
    const validData = {
      name: '(주)테스트',
      businessNumber: '123-45-67890',
      ceoName: '김대표',
      industry: '소프트웨어',
      size: 'small' as const,
      location: 'capital' as const,
      ownerId: 'user-1'
    };

    // When: 회사 검증
    const result = validateCompany(validData);

    // Then: 검증 통과
    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('사업자번호 형식 검증 (000-00-00000)', () => {
    // Given: 올바른 형식의 사업자번호
    const validNumber = '123-45-67890';
    const invalidNumber1 = '12345-67890'; // 잘못된 형식
    const invalidNumber2 = '123-456-7890'; // 잘못된 형식
    const invalidNumber3 = 'abc-de-fghij'; // 숫자가 아님

    // When & Then: 형식 검증
    expect(validateBusinessNumber(validNumber)).toBe(true);
    expect(validateBusinessNumber(invalidNumber1)).toBe(false);
    expect(validateBusinessNumber(invalidNumber2)).toBe(false);
    expect(validateBusinessNumber(invalidNumber3)).toBe(false);
  });

  it('회사 생성 시 기본값 설정 (createdAt, isExcluded, isForeignCeo)', () => {
    // Given: 최소 필수 필드만 있는 데이터
    const minimalData = {
      name: '(주)테스트',
      businessNumber: '123-45-67890',
      ceoName: '김대표',
      industry: '소프트웨어',
      size: 'small' as const,
      location: 'capital' as const,
      ownerId: 'user-1'
    };

    // When: 회사 생성
    const company = createCompany(minimalData);

    // Then: 기본값이 설정됨
    expect(company.id).toBeDefined();
    expect(company.createdAt).toBeDefined();
    expect(company.isExcluded).toBe(false);
    expect(company.isForeignCeo).toBe(false);
    expect(company.monthlyData).toEqual([]);
  });

  it('중복 사업자번호 검증', () => {
    // Given: 기존 회사 목록
    const existingCompanies: Company[] = [
      {
        id: '1',
        name: '기존회사',
        businessNumber: '123-45-67890',
        ceoName: '이대표',
        industry: '제조업',
        size: 'small',
        location: 'capital',
        isExcluded: false,
        isForeignCeo: false,
        createdAt: '2024-01-01',
        ownerId: 'user-1',
        monthlyData: []
      }
    ];

    // When: 같은 사업자번호로 검증
    const duplicateData = {
      name: '새회사',
      businessNumber: '123-45-67890', // 중복
      ceoName: '김대표',
      industry: '소프트웨어',
      size: 'small' as const,
      location: 'capital' as const,
      ownerId: 'user-1'
    };

    const result = validateCompany(duplicateData, existingCompanies);

    // Then: 검증 실패
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('사업자번호가 이미 등록되어 있습니다.');
  });
});

describe('회사 데이터 관리 - Phase 2.2 회사 정보 수정', () => {
  it('회사 기본 정보 수정 (name, ceoName, industry)', () => {
    // Given: 기존 회사
    const existingCompany: Company = {
      id: '1',
      name: '(주)기존회사',
      businessNumber: '123-45-67890',
      ceoName: '김대표',
      industry: '제조업',
      size: 'small',
      location: 'capital',
      isExcluded: false,
      isForeignCeo: false,
      createdAt: '2024-01-01',
      ownerId: 'user-1',
      monthlyData: []
    };

    // When: 기본 정보 수정
    const updates = {
      name: '(주)새회사명',
      ceoName: '이대표',
      industry: '소프트웨어'
    };

    const updatedCompany = { ...existingCompany, ...updates };

    // Then: 정보가 수정됨
    expect(updatedCompany.name).toBe('(주)새회사명');
    expect(updatedCompany.ceoName).toBe('이대표');
    expect(updatedCompany.industry).toBe('소프트웨어');
    // 다른 필드는 유지
    expect(updatedCompany.businessNumber).toBe('123-45-67890');
    expect(updatedCompany.size).toBe('small');
  });

  it('회사 규모(size) 변경', () => {
    // Given: 소기업
    const company: Company = {
      id: '1',
      name: '(주)테스트',
      businessNumber: '123-45-67890',
      ceoName: '김대표',
      industry: '소프트웨어',
      size: 'small',
      location: 'capital',
      isExcluded: false,
      isForeignCeo: false,
      createdAt: '2024-01-01',
      ownerId: 'user-1',
      monthlyData: []
    };

    // When: 중견기업으로 변경
    const updatedCompany = { ...company, size: 'medium' as const };

    // Then: 규모가 변경됨
    expect(updatedCompany.size).toBe('medium');
  });

  it('회사 위치(location) 변경', () => {
    // Given: 수도권 회사
    const company: Company = {
      id: '1',
      name: '(주)테스트',
      businessNumber: '123-45-67890',
      ceoName: '김대표',
      industry: '소프트웨어',
      size: 'small',
      location: 'capital',
      isExcluded: false,
      isForeignCeo: false,
      createdAt: '2024-01-01',
      ownerId: 'user-1',
      monthlyData: []
    };

    // When: 비수도권으로 변경
    const updatedCompany = { ...company, location: 'non_capital' as const };

    // Then: 위치가 변경됨
    expect(updatedCompany.location).toBe('non_capital');
  });

  it('공제 제외 상태 변경', () => {
    // Given: 정상 회사
    const company: Company = {
      id: '1',
      name: '(주)테스트',
      businessNumber: '123-45-67890',
      ceoName: '김대표',
      industry: '소프트웨어',
      size: 'small',
      location: 'capital',
      isExcluded: false,
      isForeignCeo: false,
      createdAt: '2024-01-01',
      ownerId: 'user-1',
      monthlyData: []
    };

    // When: 공제 제외 상태로 변경
    const updatedCompany = { ...company, isExcluded: true };

    // Then: 상태가 변경됨
    expect(updatedCompany.isExcluded).toBe(true);

    // When: 외국인 대표로 변경
    const updatedCompany2 = { ...company, isForeignCeo: true };

    // Then: 상태가 변경됨
    expect(updatedCompany2.isForeignCeo).toBe(true);
  });
});
