import type { Company, CompanySize, LocationType } from '../types';

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export interface CompanyInput {
  name: string;
  businessNumber: string;
  ceoName: string;
  industry: string;
  size: CompanySize;
  location: LocationType;
  ownerId: string;
  isExcluded?: boolean;
  isForeignCeo?: boolean;
}

export function validateBusinessNumber(businessNumber: string): boolean {
  // 형식: 000-00-00000
  const pattern = /^\d{3}-\d{2}-\d{5}$/;
  return pattern.test(businessNumber);
}

export function validateCompany(
  data: CompanyInput,
  existingCompanies: Company[] = []
): ValidationResult {
  const errors: string[] = [];

  // 필수 필드 검증
  if (!data.name || data.name.trim() === '') {
    errors.push('회사명은 필수입니다.');
  }

  if (!data.businessNumber || data.businessNumber.trim() === '') {
    errors.push('사업자번호는 필수입니다.');
  } else if (!validateBusinessNumber(data.businessNumber)) {
    errors.push('사업자번호 형식이 올바르지 않습니다. (000-00-00000)');
  }

  if (!data.ceoName || data.ceoName.trim() === '') {
    errors.push('대표자명은 필수입니다.');
  }

  // 중복 사업자번호 검증
  const isDuplicate = existingCompanies.some(
    company => company.businessNumber === data.businessNumber
  );

  if (isDuplicate) {
    errors.push('사업자번호가 이미 등록되어 있습니다.');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

export function createCompany(data: CompanyInput): Company {
  const now = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  const id = `company-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

  return {
    id,
    name: data.name,
    businessNumber: data.businessNumber,
    ceoName: data.ceoName,
    industry: data.industry,
    size: data.size,
    location: data.location,
    isExcluded: data.isExcluded ?? false,
    isForeignCeo: data.isForeignCeo ?? false,
    createdAt: now,
    ownerId: data.ownerId,
    monthlyData: []
  };
}
