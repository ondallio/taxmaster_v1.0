export type UserRole = 'admin' | 'staff';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  created_at?: string;
}

export type CompanySize = 'small' | 'medium' | 'large';
export type LocationType = 'capital' | 'non_capital';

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
}

export interface MonthlyCount {
  year: number;
  month: number;
  total: number;
  youth: number;
}

export interface TaxCreditResult {
  year: number;
  totalIncrease: number;
  youthIncrease: number;
  generalIncrease: number;
  youthAmount: number;
  generalAmount: number;
  totalAmount: number;
  isEligible: boolean;
  status: 'calculated' | 'applied' | 'refund_possible';
}
