import type { Company } from '../types';
import { getCompanies, getCompany } from './supabaseCompanies';
import { getMockCompanies, getMockCompany } from './mockData';

// 폴백을 지원하는 회사 목록 조회
export async function getCompaniesWithFallback(
  userId?: string,
  useFallback: boolean = false
): Promise<Company[]> {
  if (useFallback) {
    // 개발/테스트 모드: Mock 데이터 사용
    return getMockCompanies();
  }

  try {
    // 프로덕션 모드: Supabase 사용
    return await getCompanies(userId);
  } catch (error) {
    // Supabase 연결 실패 시 Mock 데이터로 폴백
    console.warn('Supabase 연결 실패, Mock 데이터를 사용합니다:', error);
    return getMockCompanies();
  }
}

// 폴백을 지원하는 특정 회사 조회
export async function getCompanyWithFallback(
  companyId: string,
  useFallback: boolean = false
): Promise<Company | null> {
  if (useFallback) {
    return getMockCompany(companyId);
  }

  try {
    return await getCompany(companyId);
  } catch (error) {
    console.warn('Supabase 연결 실패, Mock 데이터를 사용합니다:', error);
    return getMockCompany(companyId);
  }
}
