import { describe, it, expect } from 'vitest';
import {
  validateBusinessNumber,
  validateEmployeeCount,
  validateRequiredFields
} from './validation';

describe('입력값 검증', () => {
  describe('사업자번호 검증', () => {
    it('올바른 사업자번호 형식', () => {
      // Given: 올바른 형식의 사업자번호
      const businessNumber = '123-45-67890';

      // When: 검증
      const result = validateBusinessNumber(businessNumber);

      // Then: 유효함
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('잘못된 사업자번호 형식 - 하이픈 없음', () => {
      // Given: 하이픈이 없는 사업자번호
      const businessNumber = '1234567890';

      // When: 검증
      const result = validateBusinessNumber(businessNumber);

      // Then: 유효하지 않음
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('사업자번호 형식이 올바르지 않습니다 (예: 123-45-67890)');
    });

    it('빈 사업자번호', () => {
      // Given: 빈 문자열
      const businessNumber = '';

      // When: 검증
      const result = validateBusinessNumber(businessNumber);

      // Then: 유효하지 않음
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('사업자번호를 입력해주세요');
    });
  });

  describe('직원 수 검증', () => {
    it('올바른 직원 수 (청년 <= 전체)', () => {
      // Given: 청년 직원이 전체 직원보다 적음
      const total = 10;
      const youth = 5;

      // When: 검증
      const result = validateEmployeeCount(total, youth);

      // Then: 유효함
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('잘못된 직원 수 (청년 > 전체)', () => {
      // Given: 청년 직원이 전체 직원보다 많음
      const total = 5;
      const youth = 10;

      // When: 검증
      const result = validateEmployeeCount(total, youth);

      // Then: 유효하지 않음
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('청년 직원 수는 전체 직원 수보다 클 수 없습니다');
    });

    it('음수 직원 수', () => {
      // Given: 음수 직원 수
      const total = -1;
      const youth = -1;

      // When: 검증
      const result = validateEmployeeCount(total, youth);

      // Then: 유효하지 않음
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('전체 직원 수는 0 이상이어야 합니다');
      expect(result.errors).toContain('청년 직원 수는 0 이상이어야 합니다');
    });
  });

  describe('필수 필드 검증', () => {
    it('모든 필수 필드가 채워짐', () => {
      // Given: 모든 필드가 있는 데이터
      const data = {
        name: '(주)테스트회사',
        ceoName: '김대표',
        businessNumber: '123-45-67890'
      };

      // When: 검증
      const result = validateRequiredFields(data, ['name', 'ceoName', 'businessNumber']);

      // Then: 유효함
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('필수 필드 누락', () => {
      // Given: 일부 필드가 없는 데이터
      const data = {
        name: '(주)테스트회사',
        ceoName: ''
      };

      // When: 검증
      const result = validateRequiredFields(data, ['name', 'ceoName', 'businessNumber']);

      // Then: 유효하지 않음
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });
});
