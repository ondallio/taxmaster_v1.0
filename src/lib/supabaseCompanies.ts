import { supabase, isSupabaseConnected } from './supabase';
import type { Company, MonthlyCount } from '../types';

// Supabase 연결 확인
function checkConnection() {
  if (!isSupabaseConnected()) {
    throw new Error('Supabase is not connected. Please check your environment variables.');
  }
}

// Supabase 데이터를 앱 타입으로 변환
function mapSupabaseToCompany(data: any, monthlyData: MonthlyCount[] = []): Company {
  return {
    id: data.id,
    name: data.name,
    businessNumber: data.business_number,
    ceoName: data.ceo_name,
    industry: data.industry,
    size: data.size,
    location: data.location,
    isExcluded: data.is_excluded,
    isForeignCeo: data.is_foreign_ceo,
    ownerId: data.owner_id,
    createdAt: data.created_at.split('T')[0],
    monthlyData
  };
}

// 앱 타입을 Supabase 데이터로 변환
function mapCompanyToSupabase(company: Partial<Company>) {
  return {
    name: company.name,
    business_number: company.businessNumber,
    ceo_name: company.ceoName,
    industry: company.industry,
    size: company.size,
    location: company.location,
    is_excluded: company.isExcluded,
    is_foreign_ceo: company.isForeignCeo,
    owner_id: company.ownerId
  };
}

// 회사 목록 조회
export async function getCompanies(userId?: string): Promise<Company[]> {
  checkConnection();
  let query = supabase!
    .from('companies')
    .select(`
      *,
      monthly_data (
        year,
        month,
        total,
        youth
      )
    `);

  if (userId) {
    query = query.eq('owner_id', userId);
  }

  const { data, error } = await query.order('created_at', { ascending: false });

  if (error) {
    throw new Error(`회사 목록 조회 실패: ${error.message}`);
  }

  return (data || []).map((company: any) => {
    const monthlyData = (company.monthly_data || []).map((md: any) => ({
      year: md.year,
      month: md.month,
      total: md.total,
      youth: md.youth
    }));

    return mapSupabaseToCompany(company, monthlyData);
  });
}

// 특정 회사 조회
export async function getCompany(companyId: string): Promise<Company | null> {
  checkConnection();
  const { data, error } = await supabase!
    .from('companies')
    .select(`
      *,
      monthly_data (
        year,
        month,
        total,
        youth
      )
    `)
    .eq('id', companyId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null; // 데이터 없음
    }
    throw new Error(`회사 조회 실패: ${error.message}`);
  }

  const monthlyData = (data.monthly_data || []).map((md: any) => ({
    year: md.year,
    month: md.month,
    total: md.total,
    youth: md.youth
  }));

  return mapSupabaseToCompany(data, monthlyData);
}

// 새 회사 추가
export async function createCompany(company: Omit<Company, 'id' | 'createdAt'>): Promise<Company> {
  checkConnection();
  const supabaseData = mapCompanyToSupabase(company);

  const { data, error } = await supabase!
    .from('companies')
    .insert([supabaseData])
    .select()
    .single();

  if (error) {
    throw new Error(`회사 생성 실패: ${error.message}`);
  }

  return mapSupabaseToCompany(data);
}

// 회사 정보 수정
export async function updateCompany(
  companyId: string,
  updates: Partial<Omit<Company, 'id' | 'createdAt' | 'ownerId'>>
): Promise<Company> {
  checkConnection();
  const supabaseData = mapCompanyToSupabase(updates);

  const { data, error } = await supabase!
    .from('companies')
    .update(supabaseData)
    .eq('id', companyId)
    .select()
    .single();

  if (error) {
    throw new Error(`회사 수정 실패: ${error.message}`);
  }

  return mapSupabaseToCompany(data);
}

// 회사 삭제
export async function deleteCompany(companyId: string): Promise<void> {
  checkConnection();
  const { error } = await supabase!
    .from('companies')
    .delete()
    .eq('id', companyId);

  if (error) {
    throw new Error(`회사 삭제 실패: ${error.message}`);
  }
}

// 월별 데이터 추가/수정
export async function upsertMonthlyData(
  companyId: string,
  monthlyData: MonthlyCount[]
): Promise<void> {
  checkConnection();
  const supabaseData = monthlyData.map(md => ({
    company_id: companyId,
    year: md.year,
    month: md.month,
    total: md.total,
    youth: md.youth
  }));

  const { error } = await supabase!
    .from('monthly_data')
    .upsert(supabaseData, {
      onConflict: 'company_id,year,month'
    });

  if (error) {
    throw new Error(`월별 데이터 저장 실패: ${error.message}`);
  }
}
