// Mock 데이터 - 테스트에서 사용할 샘플 데이터

export const mockCompanies = [
  {
    id: '1',
    name: '(주)테스트회사',
    businessNumber: '123-45-67890',
    ceoName: '김대표',
    industry: '소프트웨어 개발',
    size: 'small' as const,
    location: 'non_capital' as const,
    isExcluded: false,
    isForeignCeo: false,
    createdAt: '2024-01-15',
    ownerId: 'staff-1',
    monthlyData: [
      { year: 2023, month: 12, total: 10, youth: 3 },
      { year: 2024, month: 1, total: 12, youth: 5 },
    ]
  },
  {
    id: '2',
    name: '(주)중견테스트',
    businessNumber: '222-33-44444',
    ceoName: '박대표',
    industry: '제조업',
    size: 'medium' as const,
    location: 'capital' as const,
    isExcluded: false,
    isForeignCeo: false,
    createdAt: '2024-01-20',
    ownerId: 'staff-1',
    monthlyData: []
  }
];

export const mockUsers = [
  { id: 'admin-1', email: 'admin@test.com', name: '관리자', role: 'admin' as const },
  { id: 'staff-1', email: 'staff@test.com', name: '담당자', role: 'staff' as const },
];
