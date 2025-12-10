# TaxMaster - 고용증대세액공제 관리 시스템

<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

고용을 증대시킨 기업에 대한 세액공제(조세특례제한법 제29조의7)를 자동으로 계산하고 관리하는 시스템입니다.

## ✨ 주요 기능

### 📊 세액공제 계산
- **다년간 공제 계산**: 중소기업 청년등 3년, 그 외 2년간 연속 공제
- **기업규모별 공제**: 소기업/중견기업/대기업 구분
- **지역별 공제**: 수도권/비수도권 차등 적용
- **청년등 우대**: 청년, 장애인, 고령자, 경력단절여성 추가 공제

### ⚠️ 사후관리 및 추징
- 상시근로자 감소 시 자동 추징액 계산
- 순 공제 금액 (공제 - 추징) 표시
- 경고 메시지 및 주의사항 안내

### 🏢 회사 관리
- 회사 정보 등록/수정/삭제
- 월별 상시근로자 수 관리
- 사업자번호 검증

### 👥 사용자 관리
- 관리자(admin) / 담당자(staff) 권한 구분
- 담당 회사별 접근 제어

### 📄 PDF 보고서
- 세액공제 계산 결과 PDF 출력
- 월별 데이터 테이블 포함

## 🚀 시작하기

### 필수 요구사항
- Node.js 18+
- npm 또는 yarn

### 설치

```bash
# 의존성 설치
npm install

# 환경 변수 설정
cp .env.example .env.local
# .env.local 파일에 Supabase 키 입력

# 개발 서버 실행
npm run dev
```

### 테스트 실행

```bash
npm test
```

## 📋 세액공제 기준 (2024년)

### 공제금액 (1인당 연간)

| 기업규모 | 지역 | 청년등 | 일반 |
|---------|------|--------|------|
| 소기업 | 수도권 | 1,450만원 | 850만원 |
| 소기업 | 비수도권 | 1,550만원 | 950만원 |
| 중견기업 | 전국 | 800만원 | 450만원 |
| 대기업 | 전국 | 400만원 | - |

### 공제기간

| 기업규모 | 청년등 | 일반 |
|---------|--------|------|
| 중소기업 | 3년 | 2년 |
| 중견/대기업 | 2년 | 2년 |

### 청년등 범위
- 만 15세 이상 29세 이하 (군복무 최대 6년 가산)
- 장애인
- 60세 이상 고령자
- 경력단절여성

## 🏗️ 기술 스택

- **Frontend**: React, TypeScript, Tailwind CSS
- **Build**: Vite
- **Database**: Supabase
- **Testing**: Vitest, Testing Library
- **PDF**: jsPDF

## 📁 프로젝트 구조

```
src/
├── components/       # React 컴포넌트
│   ├── CompanyDetail.tsx
│   ├── CompanyList.tsx
│   ├── LoginScreen.tsx
│   └── UserManagement.tsx
├── hooks/            # React 커스텀 훅
├── lib/              # 유틸리티 라이브러리
│   ├── supabase.ts
│   ├── supabaseCompanies.ts
│   └── pdfGenerator.ts
├── types/            # TypeScript 타입 정의
│   └── index.ts
└── utils/            # 유틸리티 함수
    ├── taxCalculator.ts    # 핵심 세액공제 계산
    ├── auth.ts
    └── companyValidator.ts
```

## 📖 API 사용법

### 세액공제 계산

```typescript
import { calculateTaxCredit, calculateMultiYearTaxCredit, analyzeTaxCredits } from './utils/taxCalculator';

// 단일 연도 계산
const result = calculateTaxCredit(
  monthlyData,
  2024,           // 대상연도
  'small',        // 기업규모
  'capital',      // 소재지
  false,          // 공제제외여부
  false           // 외국인대표여부
);

// 다년간 공제 계산 (2~3년)
const multiYear = calculateMultiYearTaxCredit(
  monthlyData,
  2024,
  'small',
  'capital'
);

// 종합 분석 (공제 + 추징)
const analysis = analyzeTaxCredits(
  monthlyData,
  'small',
  'capital',
  false,
  false,
  false           // 사회보험료공제적용여부
);

console.log(analysis.netCreditAmount); // 순 공제 금액
console.log(analysis.warnings);        // 주의사항
```

## 📝 라이선스

MIT License

## 🔗 관련 링크

- [AI Studio App](https://ai.studio/apps/drive/17ethtI_CIDIPzagrb8CjE4rirNzVYs9t)
- [조세특례제한법 제29조의7](https://www.law.go.kr)
