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

-- Row Level Security (RLS) 활성화
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_data ENABLE ROW LEVEL SECURITY;

-- RLS 정책: admin은 모든 사용자 조회 가능, 본인은 자신의 정보만 조회 가능
CREATE POLICY "Users can view own data or admins can view all"
  ON users FOR SELECT
  USING (
    auth.uid() = id OR
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- RLS 정책: admin만 사용자 생성 가능
CREATE POLICY "Admins can create users"
  ON users FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- RLS 정책: admin만 사용자 수정 가능
CREATE POLICY "Admins can update users"
  ON users FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- RLS 정책: admin만 사용자 삭제 가능
CREATE POLICY "Admins can delete users"
  ON users FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- RLS 정책: admin은 모든 회사 조회 가능, staff는 자신의 회사만 조회 가능
CREATE POLICY "Admins can view all companies, staff can view own companies"
  ON companies FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND (users.role = 'admin' OR companies.owner_id = auth.uid())
    )
  );

-- RLS 정책: admin은 모든 회사 삽입 가능, staff는 자신의 회사만 삽입 가능
CREATE POLICY "Admins can insert all companies, staff can insert own companies"
  ON companies FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND (users.role = 'admin' OR companies.owner_id = auth.uid())
    )
  );

-- RLS 정책: admin은 모든 회사 수정 가능, staff는 자신의 회사만 수정 가능
CREATE POLICY "Admins can update all companies, staff can update own companies"
  ON companies FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND (users.role = 'admin' OR companies.owner_id = auth.uid())
    )
  );

-- RLS 정책: admin은 모든 회사 삭제 가능, staff는 자신의 회사만 삭제 가능
CREATE POLICY "Admins can delete all companies, staff can delete own companies"
  ON companies FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND (users.role = 'admin' OR companies.owner_id = auth.uid())
    )
  );

-- RLS 정책: 월별 데이터 조회 (회사 정책 따름)
CREATE POLICY "Users can view monthly data for accessible companies"
  ON monthly_data FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM companies
      WHERE companies.id = monthly_data.company_id
      AND EXISTS (
        SELECT 1 FROM users
        WHERE users.id = auth.uid()
        AND (users.role = 'admin' OR companies.owner_id = auth.uid())
      )
    )
  );

-- RLS 정책: 월별 데이터 삽입 (회사 정책 따름)
CREATE POLICY "Users can insert monthly data for accessible companies"
  ON monthly_data FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM companies
      WHERE companies.id = monthly_data.company_id
      AND EXISTS (
        SELECT 1 FROM users
        WHERE users.id = auth.uid()
        AND (users.role = 'admin' OR companies.owner_id = auth.uid())
      )
    )
  );

-- RLS 정책: 월별 데이터 수정 (회사 정책 따름)
CREATE POLICY "Users can update monthly data for accessible companies"
  ON monthly_data FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM companies
      WHERE companies.id = monthly_data.company_id
      AND EXISTS (
        SELECT 1 FROM users
        WHERE users.id = auth.uid()
        AND (users.role = 'admin' OR companies.owner_id = auth.uid())
      )
    )
  );

-- RLS 정책: 월별 데이터 삭제 (회사 정책 따름)
CREATE POLICY "Users can delete monthly data for accessible companies"
  ON monthly_data FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM companies
      WHERE companies.id = monthly_data.company_id
      AND EXISTS (
        SELECT 1 FROM users
        WHERE users.id = auth.uid()
        AND (users.role = 'admin' OR companies.owner_id = auth.uid())
      )
    )
  );

-- 기본 사용자 데이터 삽입 (개발용)
INSERT INTO users (name, password, role)
VALUES
  ('김관리', '123456', 'admin'),
  ('이담당', '123456', 'staff'),
  ('박담당', '123456', 'staff')
ON CONFLICT DO NOTHING;
