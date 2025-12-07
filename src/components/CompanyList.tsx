import { useState } from 'react';
import { Search, Plus } from 'lucide-react';
import type { Company } from '../types';

interface CompanyListProps {
  companies: Company[];
  onCompanyClick: (company: Company) => void;
  onAddCompany?: () => void;
}

export function CompanyList({ companies, onCompanyClick, onAddCompany }: CompanyListProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCompanies = companies.filter((company) => {
    const query = searchQuery.toLowerCase();
    return (
      company.name.toLowerCase().includes(query) ||
      company.businessNumber.includes(query)
    );
  });

  return (
    <div className="space-y-4">
      {/* 상단 바: 검색 + 회사 추가 버튼 */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="회사명 또는 사업자번호로 검색"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        {onAddCompany && (
          <button
            onClick={onAddCompany}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-5 w-5" />
            회사 추가
          </button>
        )}
      </div>

      {/* 회사 목록 */}
      <div className="space-y-2">
        {filteredCompanies.map((company) => (
          <div
            key={company.id}
            className="p-4 bg-white rounded-lg shadow hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => onCompanyClick(company)}
          >
            <h3 className="font-semibold text-lg">{company.name}</h3>
            <p className="text-sm text-gray-600">사업자번호: {company.businessNumber}</p>
            <p className="text-sm text-gray-600">대표: {company.ceoName}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
