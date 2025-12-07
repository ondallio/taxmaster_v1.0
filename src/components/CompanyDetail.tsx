import { Edit } from 'lucide-react';
import type { Company, TaxCreditResult } from '../types';

interface CompanyDetailProps {
  company: Company;
  taxCreditResults?: TaxCreditResult[];
  onEdit?: () => void;
}

export function CompanyDetail({ company, taxCreditResults, onEdit }: CompanyDetailProps) {
  const sizeLabels = {
    small: '소기업',
    medium: '중견기업',
    large: '대기업'
  };

  const locationLabels = {
    capital: '수도권',
    non_capital: '비수도권'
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

        {/* 월별 직원 수 테이블 */}
        {company.monthlyData && company.monthlyData.length > 0 && (
          <div className="mt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">월별 직원 수</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">연월</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">전체 직원</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">청년 직원</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {company.monthlyData.map((data, index) => (
                    <tr key={index}>
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {data.year}년 {data.month}월
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 text-right">
                        {data.total}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 text-right">
                        {data.youth}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 세금 공제 계산 결과 */}
        {taxCreditResults && taxCreditResults.length > 0 && (
          <div className="mt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">세금 공제 계산 결과</h3>
            <div className="space-y-3">
              {taxCreditResults.map((result, index) => (
                <div key={index} className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-sm font-medium text-gray-700">{result.year}년</p>
                      <p className="text-xs text-gray-500 mt-1">
                        증가 인원: 청년 {result.youthIncrease}명, 일반 {result.generalIncrease}명
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-blue-600">
                        {result.totalAmount.toLocaleString()}원
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        청년 {result.youthAmount.toLocaleString()} + 일반 {result.generalAmount.toLocaleString()}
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
