import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CompanyDetail } from './CompanyDetail';
import type { Company, TaxCreditResult } from '../types';

describe('CompanyDetail 컴포넌트', () => {
  it('회사 기본 정보 표시', () => {
    // Given: 회사 정보
    const company: Company = {
      id: 'company-1',
      name: '(주)테스트회사',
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

    // When: 컴포넌트 렌더링
    render(<CompanyDetail company={company} />);

    // Then: 기본 정보가 표시됨
    expect(screen.getByText('(주)테스트회사')).toBeInTheDocument();
    expect(screen.getByText('123-45-67890')).toBeInTheDocument();
    expect(screen.getByText('김대표')).toBeInTheDocument();
    expect(screen.getByText('제조업')).toBeInTheDocument();
  });

  it('월별 직원 수 테이블 렌더링', () => {
    // Given: 월별 데이터가 있는 회사
    const company: Company = {
      id: 'company-1',
      name: '(주)테스트회사',
      businessNumber: '123-45-67890',
      ceoName: '김대표',
      industry: '제조업',
      size: 'small',
      location: 'capital',
      isExcluded: false,
      isForeignCeo: false,
      createdAt: '2024-01-01',
      ownerId: 'user-1',
      monthlyData: [
        { year: 2024, month: 1, total: 10, youth: 5 },
        { year: 2024, month: 2, total: 12, youth: 6 },
        { year: 2024, month: 3, total: 15, youth: 8 }
      ]
    };

    // When: 컴포넌트 렌더링
    render(<CompanyDetail company={company} />);

    // Then: 월별 데이터가 테이블로 표시됨
    expect(screen.getByText('2024년 1월')).toBeInTheDocument();
    expect(screen.getByText('2024년 2월')).toBeInTheDocument();
    expect(screen.getByText('2024년 3월')).toBeInTheDocument();

    // 직원 수 데이터 확인 (단위: 명)
    expect(screen.getByText('10명')).toBeInTheDocument(); // 1월 전체
    expect(screen.getAllByText('5명').length).toBeGreaterThan(0); // 1월 청년 및 일반
  });

  it('세금 공제 계산 결과 표시', () => {
    // Given: 회사와 세금 공제 계산 결과
    const company: Company = {
      id: 'company-1',
      name: '(주)테스트회사',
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

    const taxCreditResults: TaxCreditResult[] = [
      {
        year: 2024,
        creditYear: 1,
        totalIncrease: 5,
        youthIncrease: 3,
        generalIncrease: 2,
        youthAmount: 43_500_000,
        generalAmount: 17_000_000,
        totalAmount: 60_500_000,
        isEligible: true,
        status: 'calculated'
      }
    ];

    // When: 컴포넌트 렌더링
    render(<CompanyDetail company={company} taxCreditResults={taxCreditResults} />);

    // Then: 세금 공제 결과가 표시됨
    expect(screen.getByText(/2024년/)).toBeInTheDocument();
    expect(screen.getByText(/60,500,000/)).toBeInTheDocument();
  });

  it('편집 모드 전환', () => {
    // Given: 회사 정보와 편집 콜백
    const company: Company = {
      id: 'company-1',
      name: '(주)테스트회사',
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

    const mockOnEdit = vi.fn();

    // When: 편집 버튼이 있는 컴포넌트 렌더링
    render(<CompanyDetail company={company} onEdit={mockOnEdit} />);

    // Then: 편집 버튼이 표시됨
    const editButton = screen.getByRole('button', { name: /편집/i });
    expect(editButton).toBeInTheDocument();

    // When: 편집 버튼 클릭
    fireEvent.click(editButton);

    // Then: 편집 콜백이 호출됨
    expect(mockOnEdit).toHaveBeenCalled();
  });
});
