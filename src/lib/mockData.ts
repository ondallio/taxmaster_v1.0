import type { Company } from '../types';

// Supabase 연결 실패 시 사용할 Mock 데이터
export const mockCompanies: Company[] = [
  {
    id: 'mock-company-1',
    name: '(주)샘플회사',
    businessNumber: '123-45-67890',
    ceoName: '김대표',
    industry: '제조업',
    size: 'small',
    location: 'capital',
    isExcluded: false,
    isForeignCeo: false,
    createdAt: '2024-01-01',
    ownerId: 'mock-user',
    monthlyData: [
      { year: 2024, month: 1, total: 10, youth: 5 },
      { year: 2024, month: 2, total: 12, youth: 6 }
    ]
  },
  {
    id: 'mock-company-2',
    name: '(주)데모기업',
    businessNumber: '987-65-43210',
    ceoName: '이대표',
    industry: 'IT',
    size: 'medium',
    location: 'non_capital',
    isExcluded: false,
    isForeignCeo: false,
    createdAt: '2024-01-15',
    ownerId: 'mock-user',
    monthlyData: [
      { year: 2024, month: 1, total: 20, youth: 10 },
      { year: 2024, month: 2, total: 25, youth: 12 }
    ]
  }
];

export function getMockCompanies(): Company[] {
  return mockCompanies;
}

export function getMockCompany(companyId: string): Company | null {
  return mockCompanies.find(c => c.id === companyId) || null;
}
