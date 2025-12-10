import { Edit, AlertTriangle, TrendingUp, TrendingDown, Info } from 'lucide-react';
import type { Company, TaxCreditResult, MultiYearTaxCreditResult, ClawbackResult, TaxCreditAnalysis } from '../types';

interface CompanyDetailProps {
  company: Company;
  taxCreditResults?: TaxCreditResult[];
  taxCreditAnalysis?: TaxCreditAnalysis;
  onEdit?: () => void;
}

export function CompanyDetail({ company, taxCreditResults, taxCreditAnalysis, onEdit }: CompanyDetailProps) {
  const sizeLabels = {
    small: '소기업',
    medium: '중견기업',
    large: '대기업'
  };

  const locationLabels = {
    capital: '수도권',
    non_capital: '비수도권'
  };

  // 공제 기간 표시용
  const creditPeriodLabels = {
    small: { youth: '3년', general: '2년' },
    medium: { youth: '2년', general: '2년' },
    large: { youth: '2년', general: '-' },
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-900">{company.name}</h2>
          {onEdit && (
            <button
              onClick={onEdit}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              <Edit className="h-4 w-4" />
              편집
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">사업자번호</label>
            <p className="mt-1 text-gray-900">{company.businessNumber}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">대표자명</label>
            <p className="mt-1 text-gray-900">{company.ceoName}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">업종</label>
            <p className="mt-1 text-gray-900">{company.industry}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">기업 규모</label>
            <p className="mt-1 text-gray-900">{sizeLabels[company.size]}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">소재지</label>
            <p className="mt-1 text-gray-900">{locationLabels[company.location]}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">등록일</label>
            <p className="mt-1 text-gray-900">{company.createdAt}</p>
          </div>
        </div>

        {/* 공제 기간 안내 */}
        <div className="mt-4 p-3 bg-blue-50 rounded-lg">
          <div className="flex items-start gap-2">
            <Info className="h-5 w-5 text-blue-500 mt-0.5" />
            <div className="text-sm text-blue-700">
              <p className="font-medium">고용증대세액공제 안내 ({sizeLabels[company.size]})</p>
              <p className="mt-1">
                • 청년등: {creditPeriodLabels[company.size].youth}간 공제 
                | 일반: {creditPeriodLabels[company.size].general}간 공제
              </p>
              <p>• 공제 후 상시근로자 감소 시 추징 발생 가능</p>
            </div>
          </div>
        </div>

        {/* 공제 제외 경고 */}
        {(company.isExcluded || company.isForeignCeo) && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500 mt-0.5" />
              <div className="text-sm text-red-700">
                <p className="font-medium">공제 제외 대상</p>
                {company.isExcluded && <p>• 소비성서비스업으로 공제 대상에서 제외됩니다.</p>}
                {company.isForeignCeo && <p>• 외국인 대표로 공제 대상에서 제외됩니다.</p>}
              </div>
            </div>
          </div>
        )}

        {/* 월별 직원 수 테이블 */}
        {company.monthlyData && company.monthlyData.length > 0 && (
          <div className="mt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">월별 상시근로자 수</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">연월</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">전체 직원</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">청년등 직원</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">일반 직원</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {company.monthlyData.map((data, index) => (
                    <tr key={index}>
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {data.year}년 {data.month}월
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 text-right">
                        {data.total}명
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 text-right">
                        {data.youth}명
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500 text-right">
                        {data.total - data.youth}명
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 종합 세액공제 분석 결과 (신규) */}
        {taxCreditAnalysis && (
          <div className="mt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">세액공제 종합 분석</h3>
            
            {/* 경고 메시지 */}
            {taxCreditAnalysis.warnings.length > 0 && (
              <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
                  <div className="text-sm text-yellow-700">
                    <p className="font-medium">주의사항</p>
                    <ul className="mt-1 list-disc list-inside">
                      {taxCreditAnalysis.warnings.map((warning, idx) => (
                        <li key={idx}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* 순 공제 금액 요약 */}
            <div className="mb-4 p-4 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg text-white">
              <p className="text-sm opacity-90">순 공제 가능 금액</p>
              <p className="text-3xl font-bold mt-1">
                {taxCreditAnalysis.netCreditAmount.toLocaleString()}원
              </p>
              <p className="text-xs opacity-75 mt-2">
                (총 공제 - 추징)
              </p>
            </div>

            {/* 연도별 공제 내역 */}
            {taxCreditAnalysis.credits.map((credit, idx) => (
              <MultiYearCreditCard key={idx} credit={credit} />
            ))}

            {/* 추징 내역 */}
            {taxCreditAnalysis.clawbacks.length > 0 && (
              <div className="mt-4">
                <h4 className="text-md font-semibold text-red-700 mb-2 flex items-center gap-2">
                  <TrendingDown className="h-4 w-4" />
                  추징(환수) 내역
                </h4>
                {taxCreditAnalysis.clawbacks.map((clawback, idx) => (
                  <ClawbackCard key={idx} clawback={clawback} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* 기존 단일 연도 세금 공제 계산 결과 (하위 호환) */}
        {!taxCreditAnalysis && taxCreditResults && taxCreditResults.length > 0 && (
          <div className="mt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">세금 공제 계산 결과</h3>
            <div className="space-y-3">
              {taxCreditResults.map((result, index) => (
                <div key={index} className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-sm font-medium text-gray-700">{result.year}년</p>
                      <p className="text-xs text-gray-500 mt-1">
                        증가 인원: 청년등 {result.youthIncrease}명, 일반 {result.generalIncrease}명
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-blue-600">
                        {result.totalAmount.toLocaleString()}원
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        청년등 {result.youthAmount.toLocaleString()} + 일반 {result.generalAmount.toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// 다년간 공제 카드 컴포넌트
function MultiYearCreditCard({ credit }: { credit: MultiYearTaxCreditResult }) {
  return (
    <div className="mb-4 border border-gray-200 rounded-lg overflow-hidden">
      <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-green-600" />
            <span className="font-semibold text-gray-900">{credit.baseYear}년 증가분</span>
          </div>
          <div className="text-sm text-gray-500">
            공제 기간: {credit.creditPeriod}년
          </div>
        </div>
      </div>
      <div className="p-4">
        <div className="grid grid-cols-2 gap-4 mb-3">
          <div className="text-sm">
            <span className="text-gray-500">청년등 증가:</span>
            <span className="ml-2 font-medium">{credit.results[0]?.youthIncrease || 0}명</span>
          </div>
          <div className="text-sm">
            <span className="text-gray-500">일반 증가:</span>
            <span className="ml-2 font-medium">{credit.results[0]?.generalIncrease || 0}명</span>
          </div>
        </div>
        
        <div className="space-y-2">
          {credit.results.map((result, idx) => (
            <div key={idx} className="flex justify-between items-center p-2 bg-blue-50 rounded">
              <span className="text-sm text-gray-700">
                {result.creditYear}년차 ({result.year}년)
              </span>
              <span className="font-medium text-blue-700">
                {result.totalAmount.toLocaleString()}원
              </span>
            </div>
          ))}
        </div>
        
        <div className="mt-3 pt-3 border-t border-gray-200 flex justify-between items-center">
          <span className="font-medium text-gray-700">총 공제 금액</span>
          <span className="text-xl font-bold text-blue-600">
            {credit.totalCreditAmount.toLocaleString()}원
          </span>
        </div>
      </div>
    </div>
  );
}

// 추징 카드 컴포넌트
function ClawbackCard({ clawback }: { clawback: ClawbackResult }) {
  return (
    <div className="mb-2 p-3 bg-red-50 border border-red-200 rounded-lg">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-sm font-medium text-red-800">{clawback.year}년</p>
          <p className="text-xs text-red-600 mt-1">{clawback.reason}</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold text-red-600">
            -{clawback.clawbackAmount.toLocaleString()}원
          </p>
        </div>
      </div>
    </div>
  );
}
