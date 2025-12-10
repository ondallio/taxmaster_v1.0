export type UserRole = 'admin' | 'staff';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  created_at?: string;
}

export type CompanySize = 'small' | 'medium' | 'large';
export type LocationType = 'capital' | 'non_capital';

/**
 * 청년등 유형 (조특법 제29조의7)
 * - youth: 만 15세 이상 29세 이하 (군복무 최대 6년 가산)
 * - disabled: 장애인
 * - senior: 60세 이상
 * - careerBreak: 경력단절여성
 */
export type YouthEtcType = 'youth' | 'disabled' | 'senior' | 'careerBreak';

/**
 * 상시근로자 제외 사유 (조특법 시행령)
 */
export type ExclusionReason = 
  | 'shortTermContract'    // 근로계약기간 1년 미만
  | 'partTime'             // 단시간근로자 (주 15시간 미만)
  | 'executive'            // 법인의 임원
  | 'majorShareholder'     // 최대주주/출자자 및 특수관계인
  | 'dailyWorker';         // 일용근로자

export interface Company {
  id: string;
  name: string;
  businessNumber: string;
  ceoName: string;
  industry: string;
  size: CompanySize;
  location: LocationType;
  isExcluded: boolean;
  isForeignCeo: boolean;
  createdAt: string;
  ownerId: string;
  monthlyData?: MonthlyCount[];
  // 사회보험료 세액공제 적용 여부 (중복공제 배제용)
  hasSocialInsuranceCredit?: boolean;
}

export interface MonthlyCount {
  year: number;
  month: number;
  total: number;           // 상시근로자 총수
  youth: number;           // 청년등 상시근로자 수
  // 선택적: 상세 인원 정보 (검증용)
  excludedCount?: number;  // 상시근로자 제외 인원
}

/**
 * 연간 상시근로자 평균 계산 결과
 */
export interface AnnualAverage {
  year: number;
  total: number;           // 상시근로자 연평균
  youth: number;           // 청년등 연평균
  monthCount: number;      // 사업 영위 월수
  dataMonths: number;      // 실제 데이터가 있는 월수
}

/**
 * 세액공제 계산 결과 (확장)
 */
export interface TaxCreditResult {
  year: number;
  creditYear: number;      // 공제 연차 (1년차, 2년차, 3년차)
  totalIncrease: number;
  youthIncrease: number;
  generalIncrease: number;
  youthAmount: number;
  generalAmount: number;
  totalAmount: number;
  isEligible: boolean;
  status: 'calculated' | 'applied' | 'refund_possible';
}

/**
 * 다년간 세액공제 결과 (공제기간 포함)
 */
export interface MultiYearTaxCreditResult {
  baseYear: number;                    // 증가 발생 연도
  results: TaxCreditResult[];          // 연차별 공제 결과 (1~3년차)
  totalCreditAmount: number;           // 총 공제 가능 금액
  creditPeriod: number;                // 공제 기간 (2년 또는 3년)
}

/**
 * 추징(환수) 계산 결과
 */
export interface ClawbackResult {
  year: number;                        // 감소 발생 연도
  decreaseCount: number;               // 감소 인원
  youthDecrease: number;               // 청년등 감소 인원
  generalDecrease: number;             // 일반 감소 인원
  clawbackAmount: number;              // 추징 금액
  reason: string;                      // 추징 사유
}

/**
 * 종합 세액공제 분석 결과
 */
export interface TaxCreditAnalysis {
  credits: MultiYearTaxCreditResult[]; // 연도별 공제 결과
  clawbacks: ClawbackResult[];         // 추징 내역
  netCreditAmount: number;             // 순 공제 금액 (공제 - 추징)
  warnings: string[];                  // 주의사항
}
