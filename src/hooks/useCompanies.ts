import { useState, useCallback } from 'react';
import type { Company, MonthlyCount } from '../types';
import { getCompanies, updateCompany, upsertMonthlyData } from '../lib/supabaseCompanies';

export function useCompanies(userId?: string) {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // 회사 목록 조회
  const fetchCompanies = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getCompanies(userId);
      setCompanies(data);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // 낙관적 업데이트: 월별 데이터 수정
  const updateMonthlyDataOptimistic = useCallback(async (
    companyId: string,
    monthlyData: MonthlyCount[]
  ) => {
    // 1. 먼저 UI를 즉시 업데이트 (낙관적)
    const previousCompanies = [...companies];
    setCompanies(prevCompanies =>
      prevCompanies.map(company =>
        company.id === companyId
          ? { ...company, monthlyData }
          : company
      )
    );

    try {
      // 2. 서버에 실제 업데이트 요청
      await upsertMonthlyData(companyId, monthlyData);
    } catch (err) {
      // 3. 실패 시 이전 상태로 롤백
      setCompanies(previousCompanies);
      setError(err as Error);
      throw err;
    }
  }, [companies]);

  // 낙관적 업데이트: 회사 정보 수정
  const updateCompanyOptimistic = useCallback(async (
    companyId: string,
    updates: Partial<Omit<Company, 'id' | 'createdAt' | 'ownerId'>>
  ) => {
    // 1. UI 즉시 업데이트
    const previousCompanies = [...companies];
    setCompanies(prevCompanies =>
      prevCompanies.map(company =>
        company.id === companyId
          ? { ...company, ...updates }
          : company
      )
    );

    try {
      // 2. 서버 업데이트
      await updateCompany(companyId, updates);
    } catch (err) {
      // 3. 실패 시 롤백
      setCompanies(previousCompanies);
      setError(err as Error);
      throw err;
    }
  }, [companies]);

  return {
    companies,
    loading,
    error,
    fetchCompanies,
    updateMonthlyDataOptimistic,
    updateCompanyOptimistic
  };
}
