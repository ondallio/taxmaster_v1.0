import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CompanyList } from './CompanyList';
import type { Company } from '../types';

describe('CompanyList 컴포넌트', () => {
  it('회사 목록 렌더링', () => {
    // Given: 회사 목록
    const companies: Company[] = [
      {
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
        ownerId: 'user-1'
      },
      {
        id: 'company-2',
        name: '(주)두번째회사',
        businessNumber: '123-45-67891',
        ceoName: '이대표',
        industry: 'IT',
        size: 'medium',
        location: 'non_capital',
        isExcluded: false,
        isForeignCeo: false,
        createdAt: '2024-01-02',
        ownerId: 'user-1'
      }
    ];

    const mockOnCompanyClick = vi.fn();

    // When: 컴포넌트 렌더링
    render(<CompanyList companies={companies} onCompanyClick={mockOnCompanyClick} />);

    // Then: 회사명이 표시됨
    expect(screen.getByText('(주)테스트회사')).toBeInTheDocument();
    expect(screen.getByText('(주)두번째회사')).toBeInTheDocument();
  });

  it('검색 기능 (회사명, 사업자번호)', () => {
    // Given: 회사 목록
    const companies: Company[] = [
      {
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
        ownerId: 'user-1'
      },
      {
        id: 'company-2',
        name: '(주)두번째회사',
        businessNumber: '987-65-43210',
        ceoName: '이대표',
        industry: 'IT',
        size: 'medium',
        location: 'non_capital',
        isExcluded: false,
        isForeignCeo: false,
        createdAt: '2024-01-02',
        ownerId: 'user-1'
      }
    ];

    const mockOnCompanyClick = vi.fn();
    render(<CompanyList companies={companies} onCompanyClick={mockOnCompanyClick} />);

    // When: 검색어 입력 (회사명으로 검색)
    const searchInput = screen.getByPlaceholderText(/검색/i);
    fireEvent.change(searchInput, { target: { value: '테스트' } });

    // Then: 테스트회사만 표시됨
    expect(screen.getByText('(주)테스트회사')).toBeInTheDocument();
    expect(screen.queryByText('(주)두번째회사')).not.toBeInTheDocument();

    // When: 사업자번호로 검색
    fireEvent.change(searchInput, { target: { value: '987-65' } });

    // Then: 두번째회사만 표시됨
    expect(screen.queryByText('(주)테스트회사')).not.toBeInTheDocument();
    expect(screen.getByText('(주)두번째회사')).toBeInTheDocument();

    // When: 검색어 초기화
    fireEvent.change(searchInput, { target: { value: '' } });

    // Then: 모든 회사가 표시됨
    expect(screen.getByText('(주)테스트회사')).toBeInTheDocument();
    expect(screen.getByText('(주)두번째회사')).toBeInTheDocument();
  });

  it('회사 추가 버튼', () => {
    // Given: 빈 회사 목록
    const companies: Company[] = [];
    const mockOnCompanyClick = vi.fn();
    const mockOnAddCompany = vi.fn();

    // When: 컴포넌트 렌더링
    render(<CompanyList companies={companies} onCompanyClick={mockOnCompanyClick} onAddCompany={mockOnAddCompany} />);

    // Then: 회사 추가 버튼이 표시됨
    const addButton = screen.getByRole('button', { name: /회사 추가/i });
    expect(addButton).toBeInTheDocument();

    // When: 버튼 클릭
    fireEvent.click(addButton);

    // Then: 콜백 호출됨
    expect(mockOnAddCompany).toHaveBeenCalled();
  });

  it('회사 클릭 시 상세 화면 이동', () => {
    // Given: 회사 목록
    const companies: Company[] = [
      {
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
        ownerId: 'user-1'
      }
    ];

    const mockOnCompanyClick = vi.fn();
    render(<CompanyList companies={companies} onCompanyClick={mockOnCompanyClick} />);

    // When: 회사 클릭
    const companyItem = screen.getByText('(주)테스트회사');
    fireEvent.click(companyItem);

    // Then: 콜백이 회사 정보와 함께 호출됨
    expect(mockOnCompanyClick).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'company-1',
        name: '(주)테스트회사'
      })
    );
  });
});
