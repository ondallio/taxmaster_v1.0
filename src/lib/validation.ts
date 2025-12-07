// 입력값 검증 함수

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

// 사업자번호 검증 (000-00-00000 형식)
export function validateBusinessNumber(businessNumber: string): ValidationResult {
  const errors: string[] = [];

  if (!businessNumber || businessNumber.trim() === '') {
    errors.push('사업자번호를 입력해주세요');
    return { isValid: false, errors };
  }

  const pattern = /^\d{3}-\d{2}-\d{5}$/;
  if (!pattern.test(businessNumber)) {
    errors.push('사업자번호 형식이 올바르지 않습니다 (예: 123-45-67890)');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

// 직원 수 검증 (청년 직원 <= 전체 직원)
export function validateEmployeeCount(total: number, youth: number): ValidationResult {
  const errors: string[] = [];

  if (total < 0) {
    errors.push('전체 직원 수는 0 이상이어야 합니다');
  }

  if (youth < 0) {
    errors.push('청년 직원 수는 0 이상이어야 합니다');
  }

  if (youth > total) {
    errors.push('청년 직원 수는 전체 직원 수보다 클 수 없습니다');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

// 필수 필드 검증
export function validateRequiredFields(data: Record<string, any>, fields: string[]): ValidationResult {
  const errors: string[] = [];

  for (const field of fields) {
    if (!data[field] || (typeof data[field] === 'string' && data[field].trim() === '')) {
      errors.push(`${field}을(를) 입력해주세요`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}
