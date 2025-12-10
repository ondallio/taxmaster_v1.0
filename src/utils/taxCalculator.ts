import type { 
  CompanySize, 
  LocationType, 
  MonthlyCount, 
  TaxCreditResult,
  AnnualAverage,
  MultiYearTaxCreditResult,
  ClawbackResult,
  TaxCreditAnalysis
} from '../types';

/**
 * 고용증대세액공제 1인당 공제금액 (2024년 기준)
 * 조세특례제한법 제29조의7
 */
export const CREDIT_RATES = {
  small: {
    capital: { youth: 14_500_000, general: 8_500_000 },
    non_capital: { youth: 15_500_000, general: 9_500_000 },
  },
  medium: {
    capital: { youth: 8_000_000, general: 4_500_000 },
    non_capital: { youth: 8_000_000, general: 4_500_000 },
  },
  large: {
    capital: { youth: 4_000_000, general: 0 },
    non_capital: { youth: 4_000_000, general: 0 },
  }
};

/**
 * 공제 기간 (조특법 제29조의7)
 * - 중소기업 청년등: 3년
 * - 그 외: 2년
 */
export const CREDIT_PERIODS = {
  small: { youth: 3, general: 2 },
  medium: { youth: 2, general: 2 },
  large: { youth: 2, general: 2 },
};

/**
 * 사후관리 기간 (공제 후 유지해야 하는 기간)
 * 공제기간과 동일
 */
export const CLAWBACK_PERIODS = CREDIT_PERIODS;

/**
 * 상시근로자 연평균 계산 (세법 기준)
 * 
 * 세법 규정: 해당 과세연도의 매월 말일 현재 상시근로자 수의 합 ÷ 해당 과세연도의 개월 수
 * - 12개월 사업: 12로 나눔
 * - 신규사업/폐업: 실제 사업 영위 월수로 나눔
 * 
 * @param monthlyData 월별 직원 수 데이터
 * @param year 계산 대상 연도
 * @param businessMonths 사업 영위 월수 (기본값: 12)
 */
export function calculateAnnualAverage(
  monthlyData: MonthlyCount[],
  year: number,
  businessMonths: number = 12
): AnnualAverage {
  const yearData = monthlyData.filter(d => d.year === year);
  
  if (yearData.length === 0) {
    return { 
      year, 
      total: 0, 
      youth: 0, 
      monthCount: businessMonths,
      dataMonths: 0 
    };
  }

  const totalSum = yearData.reduce((sum, d) => sum + d.total, 0);
  const youthSum = yearData.reduce((sum, d) => sum + d.youth, 0);

  // 데이터가 없는 월은 0으로 처리하여 합산
  // 실제 계산: (데이터 있는 월의 합) / (사업 영위 월수)
  // 데이터가 일부만 있는 경우, 해당 데이터만의 평균 × (데이터 월수 / 사업월수) 또는
  // 실무적으로 데이터가 있는 월만 계산하되 경고 표시
  
  // 세법 엄격 적용: 사업 월수로 나눔 (데이터 없는 월은 0 처리)
  const divisor = Math.max(businessMonths, yearData.length);

  return {
    year,
    total: Math.floor((totalSum / divisor) * 100) / 100, // 소수점 2자리
    youth: Math.floor((youthSum / divisor) * 100) / 100,
    monthCount: businessMonths,
    dataMonths: yearData.length
  };
}

/**
 * 상시근로자 증가 인원 계산
 * 
 * 세법 규정:
 * - 전체 증가 = max(0, 당해연도 평균 - 직전연도 평균)
 * - 청년등 증가 = min(전체 증가, 청년등 순증가)
 * - 일반 증가 = 전체 증가 - 청년등 증가
 * 
 * 특이 케이스 처리:
 * - 청년은 증가했으나 전체가 감소한 경우: 전체 기준으로 0
 * - 세법상 "전체 상시근로자 수가 감소하지 않은 경우"에만 공제 가능
 */
export function calculateIncrease(
  current: AnnualAverage,
  previous: AnnualAverage
): { totalIncrease: number; youthIncrease: number; generalIncrease: number } {
  // 전체 상시근로자 증가분 (소수점 이하 버림)
  const totalIncreaseRaw = current.total - previous.total;
  const totalIncrease = Math.max(0, Math.floor(totalIncreaseRaw * 100) / 100);

  // 청년등 상시근로자 증가분
  const youthIncreaseRaw = current.youth - previous.youth;
  
  // 전체가 증가하지 않으면 공제 대상 없음
  if (totalIncrease <= 0) {
    return { totalIncrease: 0, youthIncrease: 0, generalIncrease: 0 };
  }

  // 청년등 실제 공제 대상 인원 = min(전체 증가, 청년등 순증가)
  // 청년등이 감소했으면 0
  const youthIncrease = Math.max(0, Math.min(totalIncrease, Math.floor(youthIncreaseRaw * 100) / 100));
  
  // 일반 증가 = 전체 증가 - 청년등 증가
  const generalIncrease = Math.floor((totalIncrease - youthIncrease) * 100) / 100;

  return { totalIncrease, youthIncrease, generalIncrease };
}

/**
 * 단일 연도 세액공제 계산 (1년차)
 */
export function calculateTaxCredit(
  monthlyData: MonthlyCount[],
  targetYear: number,
  companySize: CompanySize,
  location: LocationType,
  isExcluded: boolean = false,
  isForeignCeo: boolean = false,
  hasSocialInsuranceCredit: boolean = false,
  businessMonths: number = 12
): TaxCreditResult {
  const curr = calculateAnnualAverage(monthlyData, targetYear, businessMonths);
  const prev = calculateAnnualAverage(monthlyData, targetYear - 1, 12);

  const { totalIncrease, youthIncrease, generalIncrease } = calculateIncrease(curr, prev);

  // 공제 제외 조건 확인
  // 1. 소비성서비스업
  // 2. 외국인 대표
  // 3. 사회보험료 세액공제와 중복 (선택 불가, 둘 중 유리한 것 선택)
  if (isExcluded || isForeignCeo) {
    return {
      year: targetYear,
      creditYear: 1,
      totalIncrease,
      youthIncrease,
      generalIncrease,
      youthAmount: 0,
      generalAmount: 0,
      totalAmount: 0,
      isEligible: false,
      status: 'calculated'
    };
  }

  // 사회보험료 세액공제 중복 경고 (계산은 하되 경고)
  // 실제 적용 시 둘 중 하나만 선택해야 함

  const rates = CREDIT_RATES[companySize][location];
  const youthAmount = Math.floor(youthIncrease * rates.youth);
  const generalAmount = Math.floor(generalIncrease * rates.general);

  return {
    year: targetYear,
    creditYear: 1,
    totalIncrease,
    youthIncrease,
    generalIncrease,
    youthAmount,
    generalAmount,
    totalAmount: youthAmount + generalAmount,
    isEligible: (youthAmount + generalAmount) > 0,
    status: 'calculated'
  };
}

/**
 * 다년간 세액공제 계산 (공제기간 2~3년 적용)
 * 
 * 조특법 제29조의7:
 * - 중소기업 청년등: 3년간 공제
 * - 그 외: 2년간 공제
 * 
 * @param monthlyData 월별 직원 수 데이터
 * @param baseYear 증가 발생 연도 (기준연도)
 * @param companySize 기업 규모
 * @param location 소재지
 * @param isExcluded 공제 제외 여부
 * @param isForeignCeo 외국인 대표 여부
 */
export function calculateMultiYearTaxCredit(
  monthlyData: MonthlyCount[],
  baseYear: number,
  companySize: CompanySize,
  location: LocationType,
  isExcluded: boolean = false,
  isForeignCeo: boolean = false
): MultiYearTaxCreditResult {
  // 1년차 계산 (기준연도)
  const firstYearResult = calculateTaxCredit(
    monthlyData, baseYear, companySize, location, isExcluded, isForeignCeo
  );

  if (!firstYearResult.isEligible) {
    return {
      baseYear,
      results: [firstYearResult],
      totalCreditAmount: 0,
      creditPeriod: 0
    };
  }

  const results: TaxCreditResult[] = [firstYearResult];
  const rates = CREDIT_RATES[companySize][location];
  const periods = CREDIT_PERIODS[companySize];

  // 청년등 공제기간과 일반 공제기간 중 최대값
  const maxCreditPeriod = Math.max(
    firstYearResult.youthIncrease > 0 ? periods.youth : 0,
    firstYearResult.generalIncrease > 0 ? periods.general : 0
  );

  // 2년차 이후 계산
  for (let year = 2; year <= maxCreditPeriod; year++) {
    const creditYear = baseYear + year - 1;
    
    // 해당 연차에 공제 가능한 인원 확인
    // - 청년등: periods.youth 년차까지
    // - 일반: periods.general 년차까지
    const youthEligible = year <= periods.youth;
    const generalEligible = year <= periods.general;

    const youthAmount = youthEligible 
      ? Math.floor(firstYearResult.youthIncrease * rates.youth) 
      : 0;
    const generalAmount = generalEligible 
      ? Math.floor(firstYearResult.generalIncrease * rates.general) 
      : 0;

    results.push({
      year: creditYear,
      creditYear: year,
      totalIncrease: firstYearResult.totalIncrease,
      youthIncrease: youthEligible ? firstYearResult.youthIncrease : 0,
      generalIncrease: generalEligible ? firstYearResult.generalIncrease : 0,
      youthAmount,
      generalAmount,
      totalAmount: youthAmount + generalAmount,
      isEligible: (youthAmount + generalAmount) > 0,
      status: 'calculated'
    });
  }

  const totalCreditAmount = results.reduce((sum, r) => sum + r.totalAmount, 0);

  return {
    baseYear,
    results,
    totalCreditAmount,
    creditPeriod: maxCreditPeriod
  };
}

/**
 * 추징(환수) 금액 계산
 * 
 * 조특법 제29조의7 제4항:
 * 공제를 받은 과세연도 종료 후 2년(중소기업 청년등은 3년) 이내에
 * 상시근로자 수가 공제받은 연도보다 감소한 경우 추징
 * 
 * 추징액 = 감소 인원 × 1인당 공제금액
 */
export function calculateClawback(
  monthlyData: MonthlyCount[],
  creditResult: MultiYearTaxCreditResult,
  companySize: CompanySize,
  location: LocationType
): ClawbackResult[] {
  const clawbacks: ClawbackResult[] = [];
  const baseYear = creditResult.baseYear;
  const periods = CLAWBACK_PERIODS[companySize];
  const rates = CREDIT_RATES[companySize][location];

  // 기준연도의 상시근로자 수
  const baseAverage = calculateAnnualAverage(monthlyData, baseYear);

  // 사후관리 기간 동안 매년 검토
  const maxPeriod = Math.max(periods.youth, periods.general);
  
  for (let year = 1; year <= maxPeriod; year++) {
    const checkYear = baseYear + year;
    const checkAverage = calculateAnnualAverage(monthlyData, checkYear);
    
    // 데이터가 없으면 스킵 (아직 해당 연도가 안 됨)
    if (checkAverage.dataMonths === 0) continue;

    // 상시근로자 감소 확인
    const totalDecrease = Math.max(0, baseAverage.total - checkAverage.total);
    const youthDecrease = Math.max(0, baseAverage.youth - checkAverage.youth);

    if (totalDecrease > 0) {
      // 감소 인원에 대한 추징 계산
      // 감소 인원 중 청년등 감소분과 일반 감소분 구분
      const actualYouthDecrease = Math.min(totalDecrease, youthDecrease);
      const actualGeneralDecrease = totalDecrease - actualYouthDecrease;

      // 공제받은 인원 범위 내에서만 추징
      const clawbackYouth = Math.min(
        actualYouthDecrease, 
        creditResult.results[0]?.youthIncrease || 0
      );
      const clawbackGeneral = Math.min(
        actualGeneralDecrease,
        creditResult.results[0]?.generalIncrease || 0
      );

      // 해당 연차까지 받은 공제 중 추징 대상 계산
      // 감소가 발생한 연도의 연차 기준
      const youthClawbackAmount = clawbackYouth * rates.youth * Math.min(year, periods.youth);
      const generalClawbackAmount = clawbackGeneral * rates.general * Math.min(year, periods.general);

      if (youthClawbackAmount + generalClawbackAmount > 0) {
        clawbacks.push({
          year: checkYear,
          decreaseCount: totalDecrease,
          youthDecrease: clawbackYouth,
          generalDecrease: clawbackGeneral,
          clawbackAmount: Math.floor(youthClawbackAmount + generalClawbackAmount),
          reason: `${baseYear}년 대비 상시근로자 ${totalDecrease}명 감소 (청년등 ${clawbackYouth}명, 일반 ${clawbackGeneral}명)`
        });
      }
    }
  }

  return clawbacks;
}

/**
 * 종합 세액공제 분석
 * 
 * 여러 연도에 걸친 공제 및 추징을 종합 분석
 */
export function analyzeTaxCredits(
  monthlyData: MonthlyCount[],
  companySize: CompanySize,
  location: LocationType,
  isExcluded: boolean = false,
  isForeignCeo: boolean = false,
  hasSocialInsuranceCredit: boolean = false
): TaxCreditAnalysis {
  const warnings: string[] = [];
  const credits: MultiYearTaxCreditResult[] = [];
  const allClawbacks: ClawbackResult[] = [];

  // 데이터가 있는 연도 파악
  const years = [...new Set(monthlyData.map(d => d.year))].sort();
  
  if (years.length < 2) {
    warnings.push('최소 2개 연도의 데이터가 필요합니다.');
    return {
      credits: [],
      clawbacks: [],
      netCreditAmount: 0,
      warnings
    };
  }

  // 각 연도의 데이터 완전성 검증
  for (const year of years) {
    const yearData = monthlyData.filter(d => d.year === year);
    if (yearData.length < 12) {
      warnings.push(`${year}년 데이터가 ${yearData.length}개월만 있습니다. 12개월 전체 데이터 권장.`);
    }
  }

  // 사회보험료 세액공제 중복 경고
  if (hasSocialInsuranceCredit) {
    warnings.push('사회보험료 세액공제와 고용증대세액공제는 중복 적용 불가합니다. 유리한 것을 선택하세요.');
  }

  // 2번째 연도부터 공제 계산 가능 (전년도 대비)
  for (let i = 1; i < years.length; i++) {
    const targetYear = years[i];
    
    const multiYearResult = calculateMultiYearTaxCredit(
      monthlyData,
      targetYear,
      companySize,
      location,
      isExcluded,
      isForeignCeo
    );

    if (multiYearResult.totalCreditAmount > 0) {
      credits.push(multiYearResult);

      // 추징 계산
      const clawbacks = calculateClawback(
        monthlyData,
        multiYearResult,
        companySize,
        location
      );
      allClawbacks.push(...clawbacks);
    }
  }

  // 순 공제 금액 계산
  const totalCredits = credits.reduce((sum, c) => sum + c.totalCreditAmount, 0);
  const totalClawbacks = allClawbacks.reduce((sum, c) => sum + c.clawbackAmount, 0);
  const netCreditAmount = totalCredits - totalClawbacks;

  return {
    credits,
    clawbacks: allClawbacks,
    netCreditAmount,
    warnings
  };
}

/**
 * 청년등 연령 검증 (보조 함수)
 * 
 * @param birthDate 생년월일
 * @param referenceDate 기준일 (해당 과세연도 말일)
 * @param militaryMonths 군복무 개월 수 (최대 72개월 = 6년)
 */
export function isYouthEligible(
  birthDate: Date,
  referenceDate: Date,
  militaryMonths: number = 0
): boolean {
  const age = referenceDate.getFullYear() - birthDate.getFullYear();
  const monthDiff = referenceDate.getMonth() - birthDate.getMonth();
  const dayDiff = referenceDate.getDate() - birthDate.getDate();
  
  let actualAge = age;
  if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
    actualAge--;
  }

  // 군복무 기간 가산 (최대 6년)
  const militaryYears = Math.min(Math.floor(militaryMonths / 12), 6);
  const adjustedMaxAge = 29 + militaryYears;

  return actualAge >= 15 && actualAge <= adjustedMaxAge;
}

/**
 * 상시근로자 해당 여부 검증 (보조 함수)
 * 
 * 제외 대상:
 * 1. 근로계약기간 1년 미만
 * 2. 단시간근로자 (주 15시간 미만)
 * 3. 법인의 임원
 * 4. 최대주주/출자자 및 특수관계인
 * 5. 일용근로자
 */
export function isRegularWorker(
  contractMonths: number,
  weeklyHours: number,
  isExecutive: boolean,
  isMajorShareholder: boolean,
  isDailyWorker: boolean
): { eligible: boolean; reason?: string } {
  if (contractMonths < 12) {
    return { eligible: false, reason: '근로계약기간 1년 미만' };
  }
  if (weeklyHours < 15) {
    return { eligible: false, reason: '단시간근로자 (주 15시간 미만)' };
  }
  if (isExecutive) {
    return { eligible: false, reason: '법인의 임원' };
  }
  if (isMajorShareholder) {
    return { eligible: false, reason: '최대주주/출자자 또는 특수관계인' };
  }
  if (isDailyWorker) {
    return { eligible: false, reason: '일용근로자' };
  }
  return { eligible: true };
}
