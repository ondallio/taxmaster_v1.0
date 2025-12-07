-- TaxMaster App - Supabase 데이터베이스 초기 설정
-- 이 SQL을 Supabase SQL Editor에 복사해서 실행하세요

-- 사용자 테이블
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'staff')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 회사 테이블
CREATE TABLE IF NOT EXISTS companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  business_number TEXT NOT NULL UNIQUE,
  ceo_name TEXT NOT NULL,
  industry TEXT NOT NULL,
  size TEXT NOT NULL CHECK (size IN ('small', 'medium', 'large')),
  location TEXT NOT NULL CHECK (location IN ('capital', 'non_capital')),
  is_excluded BOOLEAN NOT NULL DEFAULT FALSE,
  is_foreign_ceo BOOLEAN NOT NULL DEFAULT FALSE,
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 월별 직원 수 데이터 테이블
CREATE TABLE IF NOT EXISTS monthly_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  year INTEGER NOT NULL,
  month INTEGER NOT NULL CHECK (month >= 1 AND month <= 12),
  total INTEGER NOT NULL CHECK (total >= 0),
  youth INTEGER NOT NULL CHECK (youth >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, year, month),
  CHECK (youth <= total)
);

-- 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_companies_owner_id ON companies(owner_id);
CREATE INDEX IF NOT EXISTS idx_monthly_data_company_id ON monthly_data(company_id);
CREATE INDEX IF NOT EXISTS idx_monthly_data_year_month ON monthly_data(year, month);

-- RLS 비활성화 (이메일 인증 없이 사용)
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE companies DISABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_data DISABLE ROW LEVEL SECURITY;

-- 기본 사용자 데이터 삽입
INSERT INTO users (name, password, role)
VALUES
  ('김관리', '123456', 'admin'),
  ('이담당', '123456', 'staff'),
  ('박담당', '123456', 'staff')
ON CONFLICT DO NOTHING;
