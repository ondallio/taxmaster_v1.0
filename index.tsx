import React, { useState, useEffect, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { 
  LayoutDashboard, 
  Building2, 
  Calculator, 
  FileText, 
  Plus, 
  Search, 
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  XCircle,
  TrendingUp,
  TrendingDown,
  Users,
  Calendar,
  ArrowLeft,
  Download,
  LogOut,
  User as UserIcon,
  Lock,
  ShieldCheck,
  HelpCircle,
  Info,
  ChevronDown,
  Loader2,
  Cloud,
  Settings
} from 'lucide-react';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { isSupabaseConnected } from './src/lib/supabase';
import { getCompanies, createCompany, updateCompany, upsertMonthlyData } from './src/lib/supabaseCompanies';
import { loginUser, getUsers, createUser as createUserDB, updateUser as updateUserDB, deleteUser as deleteUserDB } from './src/lib/userManagement';
import type { CreateUserDto } from './src/lib/userManagement';

// --- Types & Interfaces ---

type UserRole = 'admin' | 'staff';

interface User {
  id: string;
  name: string;
  role: UserRole;
  created_at?: string;
}

type CompanySize = 'small' | 'medium' | 'large';
type LocationType = 'capital' | 'non_capital';

interface Company {
  id: string;
  name: string;
  businessNumber: string; // 000-00-00000
  ceoName: string;
  industry: string;
  size: CompanySize;
  location: LocationType;
  isExcluded: boolean; // 소비성서비스업 등
  isForeignCeo: boolean;
  createdAt: string;
  ownerId: string; // 담당자 ID (권한 관리용)
  monthlyData?: MonthlyCount[]; // Firebase 저장용 (간소화를 위해 문서 내 포함)
}

interface MonthlyCount {
  year: number;
  month: number;
  total: number;
  youth: number;
}

interface TaxCreditResult {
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

// --- Constants (2024-2025년 기준 통합고용세액공제, 조세특례제한법 제29조의8) ---
const CREDIT_RATES = {
  small: {
    capital: { youth: 14_500_000, general: 8_500_000 },      // 중소기업 수도권: 청년등 1,450만원, 일반 850만원
    non_capital: { youth: 15_500_000, general: 9_500_000 },  // 중소기업 지방: 청년등 1,550만원, 일반 950만원
  },
  medium: {
    capital: { youth: 8_000_000, general: 4_500_000 },       // 중견기업: 청년등 800만원, 일반 450만원 (지역 무관)
    non_capital: { youth: 8_000_000, general: 4_500_000 },
  },
  large: {
    capital: { youth: 4_000_000, general: 0 },               // 대기업: 청년등 400만원, 일반 0원 (지역 무관)
    non_capital: { youth: 4_000_000, general: 0 },
  }
};

// --- DB Service Abstraction ---

// Supabase가 .env.local에서 자동으로 초기화됩니다
const isDatabaseConnected = isSupabaseConnected();

// --- Mock Data ---

const MOCK_USERS: User[] = [
  { id: 'admin-1', name: '김관리', role: 'admin' },
  { id: 'staff-1', name: '이담당', role: 'staff' },
  { id: 'staff-2', name: '박담당', role: 'staff' }
];

const MOCK_COMPANIES: Company[] = [
  {
    id: '1',
    name: '(주)타우코드',
    businessNumber: '123-45-67890',
    ceoName: '김대표',
    industry: '소프트웨어 개발',
    size: 'small',
    location: 'non_capital',
    isExcluded: false,
    isForeignCeo: false,
    createdAt: '2024-01-15',
    ownerId: 'staff-1',
    monthlyData: [
      // 2023년 12개월
      { year: 2023, month: 1, total: 10, youth: 5 },
      { year: 2023, month: 2, total: 10, youth: 5 },
      { year: 2023, month: 3, total: 10, youth: 5 },
      { year: 2023, month: 4, total: 10, youth: 5 },
      { year: 2023, month: 5, total: 10, youth: 5 },
      { year: 2023, month: 6, total: 10, youth: 5 },
      { year: 2023, month: 7, total: 10, youth: 5 },
      { year: 2023, month: 8, total: 10, youth: 5 },
      { year: 2023, month: 9, total: 10, youth: 5 },
      { year: 2023, month: 10, total: 10, youth: 5 },
      { year: 2023, month: 11, total: 10, youth: 5 },
      { year: 2023, month: 12, total: 10, youth: 5 },
      // 2024년 12개월
      { year: 2024, month: 1, total: 12, youth: 6 },
      { year: 2024, month: 2, total: 12, youth: 6 },
      { year: 2024, month: 3, total: 12, youth: 6 },
      { year: 2024, month: 4, total: 12, youth: 6 },
      { year: 2024, month: 5, total: 12, youth: 6 },
      { year: 2024, month: 6, total: 12, youth: 6 },
      { year: 2024, month: 7, total: 12, youth: 6 },
      { year: 2024, month: 8, total: 12, youth: 6 },
      { year: 2024, month: 9, total: 12, youth: 6 },
      { year: 2024, month: 10, total: 12, youth: 6 },
      { year: 2024, month: 11, total: 12, youth: 6 },
      { year: 2024, month: 12, total: 12, youth: 6 }
    ]
  },
  {
    id: '2',
    name: '(주)ABC물류',
    businessNumber: '222-33-44444',
    ceoName: '박물류',
    industry: '운수업',
    size: 'small',
    location: 'capital',
    isExcluded: false,
    isForeignCeo: false,
    createdAt: '2024-02-01',
    ownerId: 'staff-1',
    monthlyData: [
      // 2023년 12개월
      { year: 2023, month: 1, total: 15, youth: 8 },
      { year: 2023, month: 2, total: 15, youth: 8 },
      { year: 2023, month: 3, total: 15, youth: 8 },
      { year: 2023, month: 4, total: 15, youth: 8 },
      { year: 2023, month: 5, total: 15, youth: 8 },
      { year: 2023, month: 6, total: 15, youth: 8 },
      { year: 2023, month: 7, total: 15, youth: 8 },
      { year: 2023, month: 8, total: 15, youth: 8 },
      { year: 2023, month: 9, total: 15, youth: 8 },
      { year: 2023, month: 10, total: 15, youth: 8 },
      { year: 2023, month: 11, total: 15, youth: 8 },
      { year: 2023, month: 12, total: 15, youth: 8 },
      // 2024년 12개월
      { year: 2024, month: 1, total: 18, youth: 10 },
      { year: 2024, month: 2, total: 18, youth: 10 },
      { year: 2024, month: 3, total: 18, youth: 10 },
      { year: 2024, month: 4, total: 18, youth: 10 },
      { year: 2024, month: 5, total: 18, youth: 10 },
      { year: 2024, month: 6, total: 18, youth: 10 },
      { year: 2024, month: 7, total: 18, youth: 10 },
      { year: 2024, month: 8, total: 18, youth: 10 },
      { year: 2024, month: 9, total: 18, youth: 10 },
      { year: 2024, month: 10, total: 18, youth: 10 },
      { year: 2024, month: 11, total: 18, youth: 10 },
      { year: 2024, month: 12, total: 18, youth: 10 }
    ]
  },
  {
    id: '3',
    name: '(주)베스트제조',
    businessNumber: '333-44-55555',
    ceoName: '이제조',
    industry: '제조업',
    size: 'medium',
    location: 'non_capital',
    isExcluded: false,
    isForeignCeo: false,
    createdAt: '2023-11-10',
    ownerId: 'staff-2',
    monthlyData: [
      // 2022년 12개월
      { year: 2022, month: 1, total: 25, youth: 10 },
      { year: 2022, month: 2, total: 25, youth: 10 },
      { year: 2022, month: 3, total: 25, youth: 10 },
      { year: 2022, month: 4, total: 25, youth: 10 },
      { year: 2022, month: 5, total: 25, youth: 10 },
      { year: 2022, month: 6, total: 25, youth: 10 },
      { year: 2022, month: 7, total: 25, youth: 10 },
      { year: 2022, month: 8, total: 25, youth: 10 },
      { year: 2022, month: 9, total: 25, youth: 10 },
      { year: 2022, month: 10, total: 25, youth: 10 },
      { year: 2022, month: 11, total: 25, youth: 10 },
      { year: 2022, month: 12, total: 25, youth: 10 },
      // 2023년 12개월
      { year: 2023, month: 1, total: 30, youth: 15 },
      { year: 2023, month: 2, total: 30, youth: 15 },
      { year: 2023, month: 3, total: 30, youth: 15 },
      { year: 2023, month: 4, total: 30, youth: 15 },
      { year: 2023, month: 5, total: 30, youth: 15 },
      { year: 2023, month: 6, total: 30, youth: 15 },
      { year: 2023, month: 7, total: 30, youth: 15 },
      { year: 2023, month: 8, total: 30, youth: 15 },
      { year: 2023, month: 9, total: 30, youth: 15 },
      { year: 2023, month: 10, total: 30, youth: 15 },
      { year: 2023, month: 11, total: 30, youth: 15 },
      { year: 2023, month: 12, total: 30, youth: 15 },
      // 2024년 12개월
      { year: 2024, month: 1, total: 32, youth: 16 },
      { year: 2024, month: 2, total: 32, youth: 16 },
      { year: 2024, month: 3, total: 32, youth: 16 },
      { year: 2024, month: 4, total: 32, youth: 16 },
      { year: 2024, month: 5, total: 32, youth: 16 },
      { year: 2024, month: 6, total: 32, youth: 16 },
      { year: 2024, month: 7, total: 32, youth: 16 },
      { year: 2024, month: 8, total: 32, youth: 16 },
      { year: 2024, month: 9, total: 32, youth: 16 },
      { year: 2024, month: 10, total: 32, youth: 16 },
      { year: 2024, month: 11, total: 32, youth: 16 },
      { year: 2024, month: 12, total: 32, youth: 16 }
    ]
  },
  {
    id: '4',
    name: '(주)골든푸드',
    businessNumber: '444-55-66666',
    ceoName: '최요식',
    industry: '음식점업',
    size: 'small',
    location: 'capital',
    isExcluded: true,
    isForeignCeo: false,
    createdAt: '2024-03-05',
    ownerId: 'staff-1',
    monthlyData: [
      // 2023년 12개월
      { year: 2023, month: 1, total: 8, youth: 4 },
      { year: 2023, month: 2, total: 8, youth: 4 },
      { year: 2023, month: 3, total: 8, youth: 4 },
      { year: 2023, month: 4, total: 8, youth: 4 },
      { year: 2023, month: 5, total: 8, youth: 4 },
      { year: 2023, month: 6, total: 8, youth: 4 },
      { year: 2023, month: 7, total: 8, youth: 4 },
      { year: 2023, month: 8, total: 8, youth: 4 },
      { year: 2023, month: 9, total: 8, youth: 4 },
      { year: 2023, month: 10, total: 8, youth: 4 },
      { year: 2023, month: 11, total: 8, youth: 4 },
      { year: 2023, month: 12, total: 8, youth: 4 },
      // 2024년 12개월
      { year: 2024, month: 1, total: 8, youth: 4 },
      { year: 2024, month: 2, total: 8, youth: 4 },
      { year: 2024, month: 3, total: 8, youth: 4 },
      { year: 2024, month: 4, total: 8, youth: 4 },
      { year: 2024, month: 5, total: 8, youth: 4 },
      { year: 2024, month: 6, total: 8, youth: 4 },
      { year: 2024, month: 7, total: 8, youth: 4 },
      { year: 2024, month: 8, total: 8, youth: 4 },
      { year: 2024, month: 9, total: 8, youth: 4 },
      { year: 2024, month: 10, total: 8, youth: 4 },
      { year: 2024, month: 11, total: 8, youth: 4 },
      { year: 2024, month: 12, total: 8, youth: 4 }
    ]
  },
  {
    id: '5',
    name: '(주)그린에너지',
    businessNumber: '555-66-77777',
    ceoName: '강환경',
    industry: '신재생에너지',
    size: 'small',
    location: 'non_capital',
    isExcluded: false,
    isForeignCeo: false,
    createdAt: '2023-08-20',
    ownerId: 'staff-2',
    monthlyData: [
      // 2022년 12개월
      { year: 2022, month: 1, total: 20, youth: 12 },
      { year: 2022, month: 2, total: 20, youth: 12 },
      { year: 2022, month: 3, total: 20, youth: 12 },
      { year: 2022, month: 4, total: 20, youth: 12 },
      { year: 2022, month: 5, total: 20, youth: 12 },
      { year: 2022, month: 6, total: 20, youth: 12 },
      { year: 2022, month: 7, total: 20, youth: 12 },
      { year: 2022, month: 8, total: 20, youth: 12 },
      { year: 2022, month: 9, total: 20, youth: 12 },
      { year: 2022, month: 10, total: 20, youth: 12 },
      { year: 2022, month: 11, total: 20, youth: 12 },
      { year: 2022, month: 12, total: 20, youth: 12 },
      // 2023년 12개월
      { year: 2023, month: 1, total: 28, youth: 18 },
      { year: 2023, month: 2, total: 28, youth: 18 },
      { year: 2023, month: 3, total: 28, youth: 18 },
      { year: 2023, month: 4, total: 28, youth: 18 },
      { year: 2023, month: 5, total: 28, youth: 18 },
      { year: 2023, month: 6, total: 28, youth: 18 },
      { year: 2023, month: 7, total: 28, youth: 18 },
      { year: 2023, month: 8, total: 28, youth: 18 },
      { year: 2023, month: 9, total: 28, youth: 18 },
      { year: 2023, month: 10, total: 28, youth: 18 },
      { year: 2023, month: 11, total: 28, youth: 18 },
      { year: 2023, month: 12, total: 28, youth: 18 },
      // 2024년 12개월
      { year: 2024, month: 1, total: 30, youth: 20 },
      { year: 2024, month: 2, total: 30, youth: 20 },
      { year: 2024, month: 3, total: 30, youth: 20 },
      { year: 2024, month: 4, total: 30, youth: 20 },
      { year: 2024, month: 5, total: 30, youth: 20 },
      { year: 2024, month: 6, total: 30, youth: 20 },
      { year: 2024, month: 7, total: 30, youth: 20 },
      { year: 2024, month: 8, total: 30, youth: 20 },
      { year: 2024, month: 9, total: 30, youth: 20 },
      { year: 2024, month: 10, total: 30, youth: 20 },
      { year: 2024, month: 11, total: 30, youth: 20 },
      { year: 2024, month: 12, total: 30, youth: 20 }
    ]
  },
  {
    id: '6',
    name: '(주)스마트솔루션',
    businessNumber: '666-77-88888',
    ceoName: '정기술',
    industry: 'IT서비스',
    size: 'small',
    location: 'capital',
    isExcluded: false,
    isForeignCeo: false,
    createdAt: '2023-05-15',
    ownerId: 'staff-1',
    monthlyData: [
      // 2022년 12개월
      { year: 2022, month: 1, total: 18, youth: 10 },
      { year: 2022, month: 2, total: 18, youth: 10 },
      { year: 2022, month: 3, total: 18, youth: 10 },
      { year: 2022, month: 4, total: 18, youth: 10 },
      { year: 2022, month: 5, total: 18, youth: 10 },
      { year: 2022, month: 6, total: 18, youth: 10 },
      { year: 2022, month: 7, total: 18, youth: 10 },
      { year: 2022, month: 8, total: 18, youth: 10 },
      { year: 2022, month: 9, total: 18, youth: 10 },
      { year: 2022, month: 10, total: 18, youth: 10 },
      { year: 2022, month: 11, total: 18, youth: 10 },
      { year: 2022, month: 12, total: 18, youth: 10 },
      // 2023년 12개월
      { year: 2023, month: 1, total: 25, youth: 15 },
      { year: 2023, month: 2, total: 25, youth: 15 },
      { year: 2023, month: 3, total: 25, youth: 15 },
      { year: 2023, month: 4, total: 25, youth: 15 },
      { year: 2023, month: 5, total: 25, youth: 15 },
      { year: 2023, month: 6, total: 25, youth: 15 },
      { year: 2023, month: 7, total: 25, youth: 15 },
      { year: 2023, month: 8, total: 25, youth: 15 },
      { year: 2023, month: 9, total: 25, youth: 15 },
      { year: 2023, month: 10, total: 25, youth: 15 },
      { year: 2023, month: 11, total: 25, youth: 15 },
      { year: 2023, month: 12, total: 25, youth: 15 }
    ]
  }
];

// --- Components ---

const Card = ({ children, className = "", onClick }: { children?: React.ReactNode, className?: string, onClick?: () => void }) => (
  <div className={`bg-white rounded-xl border border-slate-200 shadow-sm ${className}`} onClick={onClick}>
    {children}
  </div>
);

const Badge = ({ children, variant = 'default' }: { children?: React.ReactNode, variant?: 'default' | 'success' | 'warning' | 'danger' | 'neutral' | 'indigo' }) => {
  const styles = {
    default: 'bg-slate-100 text-slate-700',
    success: 'bg-emerald-50 text-emerald-700 border border-emerald-100',
    warning: 'bg-amber-50 text-amber-700 border border-amber-100',
    danger: 'bg-rose-50 text-rose-700 border border-rose-100',
    neutral: 'bg-gray-50 text-gray-600 border border-gray-100',
    indigo: 'bg-indigo-50 text-indigo-700 border border-indigo-100'
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[variant]}`}>
      {children}
    </span>
  );
};

const Button = ({ children, onClick, variant = 'primary', className = "", disabled = false, type = "button", title }: { children?: React.ReactNode, onClick?: () => void, variant?: 'primary' | 'secondary' | 'outline' | 'ghost', className?: string, disabled?: boolean, type?: "button" | "submit", title?: string }) => {
  const base = "px-4 py-2 rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2";
  const variants = {
    primary: "bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50",
    secondary: "bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50",
    outline: "border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50",
    ghost: "text-slate-600 hover:bg-slate-100 disabled:opacity-50"
  };
  return (
    <button type={type} onClick={onClick} className={`${base} ${variants[variant]} ${className}`} disabled={disabled} title={title}>
      {children}
    </button>
  );
};

// Utils
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('ko-KR', { style: 'currency', currency: 'KRW', maximumFractionDigits: 0 }).format(amount);
};
const formatNumber = (num: number) => {
  return new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 }).format(num);
};

// --- Firebase Config Modal ---
const FirebaseConfigModal = ({ isOpen, onClose, onConnect }: { isOpen: boolean, onClose: () => void, onConnect: (config: any) => void }) => {
  const [configStr, setConfigStr] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleConnect = () => {
    try {
      // Allow user to paste JSON or just key-value pairs loosely, but standard is JSON
      // If user inputs just API key, we can't connect. Need full config.
      // For UX, let's assume they paste the full config object from Firebase Console.
      
      // Clean up the string to make it valid JSON if they pasted JS object code
      let cleaned = configStr.replace(/(\w+):/g, '"$1":').replace(/'/g, '"').replace(/,(\s*})/g, '$1');
      // If it starts with const firebaseConfig =, remove it
      if (cleaned.includes('=')) {
        cleaned = cleaned.split('=')[1].trim();
        if (cleaned.endsWith(';')) cleaned = cleaned.slice(0, -1);
      }
      
      const config = JSON.parse(cleaned);
      if (!config.apiKey || !config.projectId) {
        throw new Error("올바른 Firebase 설정 객체가 아닙니다. apiKey와 projectId가 필요합니다.");
      }
      onConnect(config);
    } catch (e) {
      setError("설정을 파싱할 수 없습니다. Firebase Console의 설정 객체(JSON)를 정확히 입력해주세요.");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-lg p-6 animate-in fade-in zoom-in duration-200">
        <div className="flex items-center gap-2 mb-4 text-slate-900">
          <Cloud className="text-orange-500" />
          <h2 className="text-xl font-bold">Google Cloud (Firebase) 연결</h2>
        </div>
        <p className="text-sm text-slate-500 mb-4">
          데이터를 실제 클라우드 DB에 저장하려면 Firebase 프로젝트 설정이 필요합니다.<br/>
          <a href="https://console.firebase.google.com/" target="_blank" className="text-blue-600 hover:underline">Firebase Console</a> {'>'} Project settings {'>'} General {'>'} Your apps에서 
          <code>firebaseConfig</code> 객체를 복사하여 붙여넣으세요.
        </p>
        
        <textarea
          className="w-full h-40 font-mono text-xs bg-slate-900 text-slate-200 p-3 rounded-lg border border-slate-700 mb-4 focus:ring-2 focus:ring-blue-500 outline-none"
          placeholder={`{
  "apiKey": "AIzaSy...",
  "authDomain": "...",
  "projectId": "...",
  "storageBucket": "...",
  "messagingSenderId": "...",
  "appId": "..."
}`}
          value={configStr}
          onChange={e => setConfigStr(e.target.value)}
        />
        
        {error && <div className="mb-4 text-xs text-rose-500 bg-rose-50 p-2 rounded">{error}</div>}

        <div className="flex gap-2 justify-end">
          <Button variant="outline" onClick={onClose}>취소 (데모 모드)</Button>
          <Button onClick={handleConnect}>연결하기</Button>
        </div>
      </Card>
    </div>
  );
};

// --- Application Screens ---

// 0. Login Screen
const LoginScreen = ({ onLogin }: { onLogin: (user: User) => void }) => {
  const [name, setName] = useState('김관리');
  const [password, setPassword] = useState('123456');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isDatabaseConnected) {
        // Supabase 로그인
        const user = await loginUser(name, password);
        onLogin(user);
      } else {
        // DEMO 모드: MOCK_USERS 사용
        const user = MOCK_USERS.find(u => u.name === name && password === '123456');
        if (user) {
          onLogin(user);
        } else {
          setError('이름 또는 비밀번호를 확인해주세요.');
          setLoading(false);
        }
      }
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 text-3xl font-bold text-slate-900 mb-2">
            <Calculator className="text-blue-600 w-8 h-8" />
            <span>TaxMaster</span>
          </div>
          <p className="text-slate-500">통합고용세액공제 관리 전문가 시스템</p>
        </div>

        <Card className="p-8 shadow-xl">
          <h2 className="text-xl font-bold text-slate-900 mb-6">로그인</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">이름</label>
              <input
                type="text"
                required
                className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                placeholder="김관리"
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">비밀번호 (6자리)</label>
              <input
                type="password"
                required
                minLength={6}
                maxLength={6}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                placeholder="123456"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </div>

            {error && (
              <div className="bg-rose-50 text-rose-600 text-sm p-3 rounded-lg flex items-center gap-2">
                <AlertCircle size={14} /> {error}
              </div>
            )}

            <Button type="submit" className="w-full py-3" disabled={loading}>
              {loading ? '로그인 중...' : '로그인'}
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-slate-100">
            <div className="text-xs text-slate-500 text-center mb-4">계정 정보 (클릭하여 입력)</div>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => { setName('김관리'); setPassword('123456'); }}
                className="text-xs bg-slate-50 p-2 rounded border hover:bg-slate-100 text-left"
              >
                <span className="font-bold block text-slate-900">관리자 (Admin)</span>
                김관리 / 123456
              </button>
              <button
                onClick={() => { setName('이담당'); setPassword('123456'); }}
                className="text-xs bg-slate-50 p-2 rounded border hover:bg-slate-100 text-left"
              >
                <span className="font-bold block text-slate-900">담당자 (Staff)</span>
                이담당 / 123456
              </button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

// 1. Dashboard
const Dashboard = ({ user, companies, onNavigate, refresh }: { user: User, companies: Company[], onNavigate: (page: string, id?: string) => void, refresh: () => void }) => {
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'eligible' | 'correction' | 'management'>('all');

  const visibleCompanies = useMemo(() => {
    if (user.role === 'admin') return companies;
    return companies.filter(c => c.ownerId === user.id);
  }, [user, companies]);

  // 경정청구 대상: 과거(2022년 또는 2023년) 데이터가 있는 회사 (과거에 공제를 받았을 가능성)
  const correctionTargetCompanies = useMemo(() => {
    return visibleCompanies.filter(c => {
      if (c.isExcluded) return false;
      const hasPastData = c.monthlyData?.some(m => m.year <= 2023);
      return hasPastData;
    });
  }, [visibleCompanies]);

  // 사후관리 중: 2023년에 증가가 있었던 회사 (현재 사후관리 중)
  const managementCompanies = useMemo(() => {
    return visibleCompanies.filter(c => {
      if (c.isExcluded) return false;
      const data2022 = c.monthlyData?.find(m => m.year === 2022 && m.month === 12);
      const data2023 = c.monthlyData?.find(m => m.year === 2023 && m.month === 12);
      if (!data2022 || !data2023) return false;
      return data2023.total > data2022.total;
    });
  }, [visibleCompanies]);

  const stats = useMemo(() => {
    return {
      total: visibleCompanies.length,
      eligible: visibleCompanies.filter(c => !c.isExcluded).length,
      correction: correctionTargetCompanies.length,
      management: managementCompanies.length,
    };
  }, [visibleCompanies, correctionTargetCompanies, managementCompanies]);

  const filteredCompanies = useMemo(() => {
    if (selectedFilter === 'all') return visibleCompanies;
    if (selectedFilter === 'eligible') return visibleCompanies.filter(c => !c.isExcluded);
    if (selectedFilter === 'correction') return correctionTargetCompanies;
    if (selectedFilter === 'management') return managementCompanies;
    return visibleCompanies;
  }, [visibleCompanies, selectedFilter, correctionTargetCompanies, managementCompanies]);

  // 알림 생성 로직
  const notifications = useMemo(() => {
    const alerts: Array<{type: string, icon: any, color: string, company: string, message: string}> = [];
    const currentYear = new Date().getFullYear();

    visibleCompanies.forEach(company => {
      if (company.isExcluded) return;

      // 1. 데이터 미입력 알림
      if (!company.monthlyData || company.monthlyData.length === 0) {
        alerts.push({
          type: 'warning',
          icon: AlertCircle,
          color: 'amber',
          company: company.name,
          message: '월별 인원 데이터를 입력해주세요.'
        });
        return;
      }

      // 2. 현재 연도 데이터 누락 확인
      const currentYearData = company.monthlyData.filter(d => d.year === currentYear);
      if (currentYearData.length === 0) {
        alerts.push({
          type: 'info',
          icon: Calendar,
          color: 'blue',
          company: company.name,
          message: `${currentYear}년 데이터를 입력하여 세액공제를 예측해보세요.`
        });
      }

      // 3. 전년 대비 인원 감소 알림
      const lastYear = currentYear - 1;
      const lastYearAvg = company.monthlyData.filter(d => d.year === lastYear).reduce((sum, d) => sum + d.total, 0) / 12;
      const thisYearAvg = company.monthlyData.filter(d => d.year === currentYear).reduce((sum, d) => sum + d.total, 0) / 12;

      if (thisYearAvg > 0 && lastYearAvg > 0 && thisYearAvg < lastYearAvg * 0.9) {
        alerts.push({
          type: 'warning',
          icon: TrendingDown,
          color: 'red',
          company: company.name,
          message: `전년 대비 인원이 ${Math.round((1 - thisYearAvg / lastYearAvg) * 100)}% 감소했습니다. 공제액 감소 예상.`
        });
      }

      // 4. 인원 증가 시 세액공제 증가 알림
      if (thisYearAvg > lastYearAvg) {
        const increase = thisYearAvg - lastYearAvg;
        const rates = CREDIT_RATES[company.size][company.location];
        const estimatedCredit = Math.round(increase * rates.general / 10000) * 10000;

        if (estimatedCredit > 5000000) {
          alerts.push({
            type: 'success',
            icon: TrendingUp,
            color: 'emerald',
            company: company.name,
            message: `전년 대비 ${increase.toFixed(1)}명 증가. 약 ${formatCurrency(estimatedCredit)} 추가 공제 예상!`
          });
        }
      }

      // 5. 경정청구 대상 알림
      if (correctionTargetCompanies.includes(company)) {
        alerts.push({
          type: 'correction',
          icon: FileText,
          color: 'green',
          company: company.name,
          message: '2021~2023년 경정청구 대상입니다. 놓친 세액공제를 환급받으세요.'
        });
      }
    });

    return alerts.slice(0, 5); // 최대 5개만 표시
  }, [visibleCompanies, correctionTargetCompanies]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">
              {user.role === 'admin' ? '전체 거래처 현황 (관리자)' : '내 담당 거래처'}
            </h1>
            {isDatabaseConnected && <Badge variant="indigo">Live DB</Badge>}
          </div>
          <p className="text-slate-500 text-sm mt-1">
            {user.name}님, {isDatabaseConnected ? '클라우드 데이터베이스에 연결되어 있습니다.' : '현재 데모 모드입니다 (새로고침 시 데이터 초기화).'}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={refresh} title="새로고침"><Settings size={16} /></Button>
          <Button onClick={() => onNavigate('register')}>
            <Plus size={16} /> 회사 등록
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card
          className={`p-5 cursor-pointer transition-all hover:shadow-md ${selectedFilter === 'all' ? 'ring-2 ring-slate-900 bg-slate-50' : ''}`}
          onClick={() => setSelectedFilter('all')}
        >
          <div className="text-slate-500 text-sm font-medium">관리 대상 회사</div>
          <div className="text-3xl font-bold text-slate-900 mt-2">{stats.total}</div>
        </Card>
        <Card
          className={`p-5 cursor-pointer transition-all hover:shadow-md ${selectedFilter === 'eligible' ? 'ring-2 ring-blue-600 bg-blue-50' : ''}`}
          onClick={() => setSelectedFilter('eligible')}
        >
          <div className="text-slate-500 text-sm font-medium">공제 가능 (예상)</div>
          <div className="text-3xl font-bold text-blue-600 mt-2">{stats.eligible}</div>
        </Card>
        <Card
          className={`p-5 cursor-pointer transition-all hover:shadow-md ${selectedFilter === 'correction' ? 'ring-2 ring-emerald-600 bg-emerald-50' : ''}`}
          onClick={() => setSelectedFilter('correction')}
        >
          <div className="text-slate-500 text-sm font-medium">경정청구 대상</div>
          <div className="text-3xl font-bold text-emerald-600 mt-2">{stats.correction}</div>
        </Card>
        <Card
          className={`p-5 cursor-pointer transition-all hover:shadow-md ${selectedFilter === 'management' ? 'ring-2 ring-amber-600 bg-amber-50' : ''}`}
          onClick={() => setSelectedFilter('management')}
        >
          <div className="text-slate-500 text-sm font-medium">사후관리 중</div>
          <div className="text-3xl font-bold text-amber-600 mt-2">{stats.management}</div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-800">
              거래처 목록
              {selectedFilter !== 'all' && (
                <span className="ml-2 text-sm font-normal text-slate-500">
                  ({filteredCompanies.length}개 표시 중)
                </span>
              )}
            </h2>
            {selectedFilter !== 'all' && (
              <button
                onClick={() => setSelectedFilter('all')}
                className="text-xs text-blue-600 hover:text-blue-700 font-medium"
              >
                전체 보기
              </button>
            )}
          </div>
          <Card className="overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3 font-medium">회사명</th>
                  <th className="px-5 py-3 font-medium">규모</th>
                  <th className="px-5 py-3 font-medium">상태</th>
                  {user.role === 'admin' && <th className="px-5 py-3 font-medium">담당자</th>}
                  <th className="px-5 py-3 font-medium text-right">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCompanies.length === 0 ? (
                  <tr>
                    <td colSpan={user.role === 'admin' ? 5 : 4} className="px-5 py-10 text-center text-slate-500">
                      {selectedFilter === 'all' ? '등록된 회사가 없습니다.' : '필터 조건에 해당하는 회사가 없습니다.'}
                    </td>
                  </tr>
                ) : (
                  filteredCompanies.map(company => (
                    <tr key={company.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3">
                        <div className="font-medium text-slate-900">{company.name}</div>
                        <div className="text-xs text-slate-400">{company.industry}</div>
                      </td>
                      <td className="px-5 py-3">
                        <span className="text-slate-600">
                          {company.size === 'small' ? '중소' : company.size === 'medium' ? '중견' : '대기업'}
                          / {company.location === 'capital' ? '수도권' : '지방'}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        {company.isExcluded ? (
                          <Badge variant="danger">공제불가</Badge>
                        ) : (
                          <Badge variant="success">가능성 높음</Badge>
                        )}
                      </td>
                      {user.role === 'admin' && (
                        <td className="px-5 py-3">
                          <span className="text-slate-500 text-xs bg-slate-100 px-2 py-1 rounded">
                            {MOCK_USERS.find(u => u.id === company.ownerId)?.name || '미배정'}
                          </span>
                        </td>
                      )}
                      <td className="px-5 py-3 text-right">
                        <Button variant="ghost" className="inline-flex h-8 px-2" onClick={() => onNavigate('detail', company.id)}>
                          상세 <ChevronRight size={14} />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </Card>
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-800">알림 센터</h2>
          <Card className="p-0 divide-y divide-slate-100">
            {notifications.length > 0 ? (
              notifications.map((notif, idx) => {
                const Icon = notif.icon;
                const colorClasses = {
                  blue: 'bg-blue-100 text-blue-600',
                  emerald: 'bg-emerald-100 text-emerald-600',
                  amber: 'bg-amber-100 text-amber-600',
                  red: 'bg-red-100 text-red-600',
                  green: 'bg-green-100 text-green-600',
                };
                return (
                  <div key={idx} className="p-4 flex gap-3 items-start hover:bg-slate-50 cursor-pointer transition-colors">
                    <div className={`${colorClasses[notif.color as keyof typeof colorClasses]} p-2 rounded-lg shrink-0`}>
                      <Icon size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">{notif.company}</p>
                      <p className="text-xs text-slate-500 mt-1">{notif.message}</p>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-4 text-center">
                <p className="text-xs text-slate-400">모든 알림을 확인했습니다.</p>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

// 2. Eligibility Check (Q&A) - 통합고용세액공제 자격 확인 (조세특례제한법 제29조의8)
const EligibilityCheck = ({ onComplete }: { onComplete: (eligible: boolean, details: Record<string, any>) => void }) => {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [showResult, setShowResult] = useState(false);
  
  const questions = [
    // 1. 기업 기본 정보
    { 
      id: 'size', 
      category: '기업 기본 정보',
      title: '귀사의 기업 규모는 무엇입니까?',
      description: '중소기업기본법 또는 조세특례제한법상 기준에 따라 판단합니다.',
      options: [
        { value: 'small', label: '중소기업', hint: '가장 높은 공제율 적용' },
        { value: 'medium', label: '중견기업', hint: '중간 수준 공제율 적용' },
        { value: 'large', label: '대기업', hint: '청년등만 공제 가능' }
      ]
    },
    { 
      id: 'location', 
      category: '기업 기본 정보',
      title: '본점 또는 주된 사업장의 소재지는 어디입니까?',
      description: '수도권 과밀억제권역 여부에 따라 공제액이 달라집니다.',
      options: [
        { value: 'capital', label: '수도권 (서울, 인천, 경기)', hint: '표준 공제율' },
        { value: 'non_capital', label: '비수도권 (지방)', hint: '추가 공제 혜택' }
      ]
    },
    
    // 2. 제외 업종 확인
    { 
      id: 'excluded_industry', 
      category: '제외 업종 확인',
      title: '다음 업종에 해당합니까?',
      description: '조세특례제한법 시행령 제27조에 따른 공제 제외 업종입니다.',
      options: [
        { value: 'no', label: '해당 없음 (공제 가능)', hint: '다음 단계로 진행' },
        { value: 'hotel', label: '호텔업, 여관업', hint: '공제 제외' },
        { value: 'liquor', label: '주점업 (일반유흥, 무도유흥, 단란주점)', hint: '공제 제외' },
        { value: 'gambling', label: '도박/사행성 게임업', hint: '공제 제외' },
        { value: 'entertainment', label: '기타 오락/유흥업', hint: '공제 제외' }
      ]
    },
    
    // 3. 상시근로자 요건
    { 
      id: 'contract_type', 
      category: '상시근로자 요건',
      title: '증가한 근로자의 근로계약 기간은?',
      description: '상시근로자는 근로계약기간이 1년 이상이어야 합니다.',
      options: [
        { value: 'permanent', label: '1년 이상 (정규직 또는 1년 이상 계약)', hint: '상시근로자 인정' },
        { value: 'temporary', label: '1년 미만 계약직', hint: '상시근로자 제외' },
        { value: 'daily', label: '일용직', hint: '상시근로자 제외' }
      ]
    },
    { 
      id: 'work_hours', 
      category: '상시근로자 요건',
      title: '증가한 근로자의 주당 근로시간은?',
      description: '상시근로자는 주당 소정근로시간이 15시간 이상이어야 합니다.',
      options: [
        { value: 'fulltime', label: '주 15시간 이상', hint: '상시근로자 인정' },
        { value: 'parttime', label: '주 15시간 미만 (단시간 근로자)', hint: '상시근로자 제외' }
      ]
    },
    { 
      id: 'worker_exclusion', 
      category: '상시근로자 요건',
      title: '증가한 근로자 중 다음에 해당하는 사람이 있습니까?',
      description: '다음에 해당하면 상시근로자에서 제외됩니다.',
      options: [
        { value: 'none', label: '해당 없음', hint: '모두 상시근로자로 인정' },
        { value: 'executive', label: '임원 (등기/비등기)', hint: '상시근로자 제외' },
        { value: 'shareholder', label: '최대주주 또는 그 배우자/직계존비속', hint: '상시근로자 제외' },
        { value: 'owner_family', label: '개인사업자 본인/배우자/직계존비속', hint: '상시근로자 제외' }
      ]
    },
    
    // 4. 고용 증가 확인
    { 
      id: 'increase', 
      category: '고용 증가 확인',
      title: '전년 대비 상시근로자 수가 증가했습니까?',
      description: '해당 과세연도의 상시근로자 수가 직전 과세연도보다 증가해야 합니다.',
      options: [
        { value: 'yes', label: '예, 증가했습니다', hint: '공제 대상' },
        { value: 'no', label: '아니오, 동일하거나 감소', hint: '공제 불가' }
      ]
    },
    { 
      id: 'youth_increase', 
      category: '고용 증가 확인',
      title: '증가한 인원 중 청년등(청년, 장애인, 60세 이상, 경력단절여성)이 있습니까?',
      description: '청년등은 더 높은 공제율이 적용됩니다. 청년: 15세~34세 (병역이행 시 최대 6년 추가)',
      options: [
        { value: 'yes', label: '예, 청년등이 포함되어 있습니다', hint: '높은 공제율 적용' },
        { value: 'no', label: '아니오, 일반 근로자만 증가', hint: '일반 공제율 적용' },
        { value: 'all_youth', label: '전원 청년등입니다', hint: '최대 공제 혜택' }
      ]
    },
    
    // 5. 사후관리 및 기타 요건
    { 
      id: 'maintain_employment', 
      category: '사후관리 요건',
      title: '공제 후 2년간 상시근로자 수를 유지할 수 있습니까?',
      description: '공제받은 후 2년 내 상시근로자가 감소하면 공제액을 추징당합니다.',
      options: [
        { value: 'yes', label: '예, 유지 가능합니다', hint: '공제 진행 가능' },
        { value: 'uncertain', label: '불확실합니다', hint: '추징 위험 있음' },
        { value: 'no', label: '감소 예정입니다', hint: '추징 위험 높음' }
      ]
    },
    { 
      id: 'tax_delinquency', 
      category: '기타 요건',
      title: '현재 국세 체납이 있습니까?',
      description: '국세 체납이 있는 경우 세액공제 적용이 제한될 수 있습니다.',
      options: [
        { value: 'no', label: '체납 없음', hint: '공제 적용 가능' },
        { value: 'yes', label: '체납 있음', hint: '체납 해결 후 진행 권장' }
      ]
    },
    { 
      id: 'minimum_tax', 
      category: '기타 요건',
      title: '최저한세 적용 대상입니까?',
      description: '최저한세 적용 시 공제 한도가 제한될 수 있습니다.',
      options: [
        { value: 'no', label: '아니오 / 잘 모르겠습니다', hint: '일반적 공제 적용' },
        { value: 'yes', label: '예, 최저한세 적용 대상입니다', hint: '공제 한도 제한 가능' }
      ]
    }
  ];

  const handleAnswer = (value: any) => {
    const currentQ = questions[step];
    const newAnswers = { ...answers, [currentQ.id]: value };
    setAnswers(newAnswers);
    
    if (step < questions.length - 1) {
      setStep(step + 1);
    } else {
      setShowResult(true);
    }
  };

  const calculateEligibility = () => {
    const issues: string[] = [];
    let isEligible = true;
    let creditType = 'general'; // 'youth' | 'general' | 'both'

    // 제외 업종 체크
    if (answers.excluded_industry !== 'no') {
      issues.push('❌ 소비성서비스업 등 제외 업종에 해당합니다.');
      isEligible = false;
    }

    // 상시근로자 요건 체크
    if (answers.contract_type !== 'permanent') {
      issues.push('❌ 1년 미만 계약직/일용직은 상시근로자로 인정되지 않습니다.');
      isEligible = false;
    }
    if (answers.work_hours === 'parttime') {
      issues.push('❌ 주 15시간 미만 단시간 근로자는 상시근로자로 인정되지 않습니다.');
      isEligible = false;
    }
    if (answers.worker_exclusion !== 'none') {
      issues.push('⚠️ 임원/최대주주 관계자 등은 상시근로자에서 제외됩니다.');
    }

    // 고용 증가 체크
    if (answers.increase !== 'yes') {
      issues.push('❌ 상시근로자 수가 증가하지 않으면 공제를 받을 수 없습니다.');
      isEligible = false;
    }

    // 청년등 여부
    if (answers.youth_increase === 'yes' || answers.youth_increase === 'all_youth') {
      creditType = answers.youth_increase === 'all_youth' ? 'youth' : 'both';
    }

    // 사후관리 경고
    if (answers.maintain_employment === 'uncertain') {
      issues.push('⚠️ 2년 내 고용 감소 시 공제액 추징 위험이 있습니다.');
    } else if (answers.maintain_employment === 'no') {
      issues.push('⚠️ 고용 감소 예정 시 공제 신청을 신중히 검토하세요.');
    }

    // 체납 경고
    if (answers.tax_delinquency === 'yes') {
      issues.push('⚠️ 국세 체납이 있으면 세액공제 적용이 제한될 수 있습니다.');
    }

    // 최저한세 경고
    if (answers.minimum_tax === 'yes') {
      issues.push('⚠️ 최저한세 적용 시 공제액이 제한될 수 있습니다.');
    }

    return { isEligible, issues, creditType, answers };
  };

  const handleComplete = () => {
    const result = calculateEligibility();
    onComplete(result.isEligible, result);
  };

  if (showResult) {
    const result = calculateEligibility();
    const rates = CREDIT_RATES[answers.size as keyof typeof CREDIT_RATES]?.[answers.location as 'capital' | 'non_capital'];
    
    return (
      <div className="max-w-2xl mx-auto py-10">
        <Card className="p-8">
          <div className="text-center mb-8">
            {result.isEligible ? (
              <>
                <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600" />
                </div>
                <h2 className="text-2xl font-bold text-emerald-700">공제 대상 가능성이 높습니다!</h2>
              </>
            ) : (
              <>
                <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <XCircle className="w-10 h-10 text-rose-600" />
                </div>
                <h2 className="text-2xl font-bold text-rose-700">공제 요건을 충족하지 않습니다</h2>
              </>
            )}
          </div>

          {/* 예상 공제액 정보 */}
          {result.isEligible && rates && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-6">
              <h3 className="font-bold text-blue-800 mb-3">💰 예상 1인당 공제액</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-white rounded-lg p-3">
                  <div className="text-slate-500">청년등 (청년, 장애인 등)</div>
                  <div className="text-xl font-bold text-blue-600">{formatCurrency(rates.youth)}</div>
                </div>
                <div className="bg-white rounded-lg p-3">
                  <div className="text-slate-500">일반 근로자</div>
                  <div className="text-xl font-bold text-slate-700">{formatCurrency(rates.general)}</div>
                </div>
              </div>
              <p className="text-xs text-blue-600 mt-3">
                * {answers.size === 'small' ? '중소기업' : answers.size === 'medium' ? '중견기업' : '대기업'} / 
                {answers.location === 'capital' ? ' 수도권' : ' 비수도권'} 기준
              </p>
            </div>
          )}

          {/* 확인 결과 상세 */}
          <div className="space-y-3 mb-8">
            <h3 className="font-bold text-slate-800">📋 확인 결과</h3>
            {result.issues.length > 0 ? (
              result.issues.map((issue, idx) => (
                <div key={idx} className={`p-3 rounded-lg text-sm ${
                  issue.startsWith('❌') ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                }`}>
                  {issue}
                </div>
              ))
            ) : (
              <div className="p-3 rounded-lg text-sm bg-emerald-50 text-emerald-700">
                ✅ 모든 기본 요건을 충족합니다.
              </div>
            )}
          </div>

          {/* 안내 사항 */}
          <div className="bg-slate-50 rounded-lg p-4 mb-6 text-sm text-slate-600">
            <h4 className="font-bold text-slate-700 mb-2">📌 유의사항</h4>
            <ul className="space-y-1 list-disc list-inside">
              <li>본 결과는 간이 자격 확인이며, 실제 공제 적용은 세무 전문가의 검토가 필요합니다.</li>
              <li>상시근로자 수는 월평균으로 계산되며, 12월 입사도 1/12로 반영됩니다.</li>
              <li>공제 후 2년간 고용을 유지하지 않으면 공제액이 추징됩니다.</li>
            </ul>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => { setStep(0); setAnswers({}); setShowResult(false); }}>
              다시 확인하기
            </Button>
            <Button className="flex-1" onClick={handleComplete}>
              회사 등록으로 이동
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const currentQ = questions[step];
  const progress = ((step + 1) / questions.length) * 100;

  return (
    <div className="max-w-2xl mx-auto py-10">
      <Card className="p-8">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-2xl font-bold">세액공제 자격 확인</h2>
          <span className="text-sm text-slate-500">{step + 1} / {questions.length}</span>
        </div>
        <p className="text-sm text-slate-500 mb-6">통합고용세액공제 (조세특례제한법 제29조의8)</p>
        
        {/* 진행률 바 */}
        <div className="mb-8">
          <div className="h-2 bg-slate-100 rounded-full">
            <div 
              className="h-2 bg-blue-600 rounded-full transition-all duration-300" 
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* 카테고리 표시 */}
        <div className="mb-4">
          <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded">
            {currentQ.category}
          </span>
        </div>

        {/* 질문 */}
        <h3 className="text-xl font-medium text-slate-800 mb-2">{currentQ.title}</h3>
        {currentQ.description && (
          <p className="text-sm text-slate-500 mb-6">{currentQ.description}</p>
        )}

        {/* 선택지 */}
        <div className="grid gap-3">
          {currentQ.options.map((opt, idx) => (
            <button 
              key={opt.value} 
              className="w-full text-left p-4 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50 transition-all flex items-center gap-3 group"
              onClick={() => handleAnswer(opt.value)}
            >
              <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center text-sm font-bold group-hover:bg-blue-200 group-hover:text-blue-700 shrink-0">
                {idx + 1}
              </div>
              <div className="flex-1">
                <span className="font-medium text-slate-700 group-hover:text-blue-900">{opt.label}</span>
                {opt.hint && (
                  <span className="block text-xs text-slate-400 mt-0.5">{opt.hint}</span>
                )}
              </div>
            </button>
          ))}
        </div>

        {/* 이전 버튼 */}
        {step > 0 && (
          <div className="mt-6 pt-4 border-t">
            <Button variant="ghost" onClick={() => setStep(step - 1)}>
              <ArrowLeft size={16} /> 이전 질문
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
};

// 3. Company Detail & Logic (Updated for Async DB)
const CompanyDetail = ({ company, onBack, onUpdateData, onUpdateCompany }: { company: Company, onBack: () => void, onUpdateData: (id: string, data: MonthlyCount[]) => Promise<void>, onUpdateCompany: (updated: Company) => Promise<void> }) => {
  const [activeTab, setActiveTab] = useState<'info' | 'input' | 'analysis' | 'report'>('input');
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState<Company>(company);

  // 현재 연도 기준으로 동적 연도 목록 생성 (과거 5년 ~ 현재 연도)
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 6 }, (_, i) => currentYear - 5 + i);
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);

  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  // Initialize with DB data or default
  const [monthlyData, setMonthlyData] = useState<MonthlyCount[]>(() => {
    const now = new Date().getFullYear();
    const startYear = now - 5;

    if (company.monthlyData && company.monthlyData.length > 0) {
      // 기존 데이터가 있으면 필요한 연도만 추가
      const existingYears = new Set(company.monthlyData.map(d => d.year));
      const data = [...company.monthlyData];

      // startYear부터 현재 연도까지 없는 연도 추가
      Array.from({ length: 6 }, (_, i) => startYear + i).forEach(year => {
        if (!existingYears.has(year)) {
          const baseTotal = 15 + (year - startYear) * 2;
          const baseYouth = 5 + (year - startYear);
          for (let m = 1; m <= 12; m++) {
            data.push({ year, month: m, total: baseTotal, youth: baseYouth });
          }
        }
      });

      return data;
    }

    // 기존 데이터가 없으면 새로 생성
    const data: MonthlyCount[] = [];
    Array.from({ length: 6 }, (_, i) => startYear + i).forEach(year => {
      const baseTotal = 15 + (year - startYear) * 2;
      const baseYouth = 5 + (year - startYear);
      for (let m = 1; m <= 12; m++) {
        data.push({ year, month: m, total: baseTotal, youth: baseYouth });
      }
    });
    return data;
  });

  const handleSaveData = async () => {
    setIsSaving(true);
    try {
      await onUpdateData(company.id, monthlyData);
      alert('데이터가 저장되었습니다.');
    } catch (e) {
      console.error(e);
      alert('저장 실패');
    } finally {
      setIsSaving(false);
    }
  };

  const calculateAnnual = (year: number) => {
    const yearData = monthlyData.filter(d => d.year === year);
    if (yearData.length === 0) return { total: 0, youth: 0 };
    const totalSum = yearData.reduce((sum, d) => sum + d.total, 0);
    const youthSum = yearData.reduce((sum, d) => sum + d.youth, 0);
    return { total: totalSum / yearData.length, youth: youthSum / yearData.length };
  };

  const analyzeTaxCredit = (targetYear: number): TaxCreditResult => {
    const curr = calculateAnnual(targetYear);
    const prev = calculateAnnual(targetYear - 1);
    const totalIncrease = Math.max(0, curr.total - prev.total);
    const youthIncreaseRaw = Math.max(0, curr.youth - prev.youth);
    let realYouthIncrease = 0;
    let realGeneralIncrease = 0;
    if (totalIncrease > 0) {
      realYouthIncrease = Math.min(totalIncrease, youthIncreaseRaw);
      realGeneralIncrease = totalIncrease - realYouthIncrease;
    }
    const rates = CREDIT_RATES[company.size][company.location];
    const youthAmount = Math.floor(realYouthIncrease * rates.youth);
    const generalAmount = Math.floor(realGeneralIncrease * rates.general);
    return {
      year: targetYear,
      totalIncrease,
      youthIncrease: realYouthIncrease,
      generalIncrease: realGeneralIncrease,
      youthAmount,
      generalAmount,
      totalAmount: youthAmount + generalAmount,
      isEligible: (youthAmount + generalAmount) > 0,
      status: 'calculated'
    };
  };

  const currentResult = analyzeTaxCredit(selectedYear);

  // PDF Generation (Same logic)
  const generatePDF = async () => {
    setIsGeneratingPdf(true);
    try {
      const pdfDoc = await PDFDocument.create();
      pdfDoc.registerFontkit(fontkit);
      
      // 로컬 폰트 사용 (public/fonts/NanumGothicLight.ttf)
      const fontBytes = await fetch('/fonts/NanumGothicLight.ttf').then(res => {
        if (!res.ok) throw new Error('폰트 파일을 찾을 수 없습니다. public/fonts/NanumGothicLight.ttf 파일을 확인하세요.');
        return res.arrayBuffer();
      });
      const customFont = await pdfDoc.embedFont(fontBytes);
      const page = pdfDoc.addPage([595.28, 841.89]);
      const { width, height } = page.getSize();
      const drawText = (text: string, x: number, y: number, size: number = 10, color = rgb(0,0,0), align: 'left' | 'center' | 'right' = 'left') => {
        const textWidth = customFont.widthOfTextAtSize(text, size);
        let xPos = x;
        if (align === 'center') xPos = x - textWidth / 2;
        if (align === 'right') xPos = x - textWidth;
        page.drawText(text, { x: xPos, y, size, font: customFont, color });
      };
      const drawLine = (y: number) => { page.drawLine({ start: { x: 50, y }, end: { x: width - 50, y }, thickness: 1, color: rgb(0.8, 0.8, 0.8) }); };
      let y = height - 60;
      drawText('통합고용세액공제 공제세액계산서 (예상)', width / 2, y, 18, rgb(0, 0, 0), 'center'); y -= 30;
      drawText(`귀속연도: ${selectedYear}년`, width / 2, y, 12, rgb(0.4, 0.4, 0.4), 'center'); y -= 40;
      drawLine(y); y -= 20;
      drawText('1. 기업 기본 정보', 50, y, 12, rgb(0, 0, 0.5)); y -= 25;
      drawText(`상호: ${company.name}`, 60, y); drawText(`사업자번호: ${company.businessNumber}`, 300, y); y -= 20;
      drawText(`대표자: ${company.ceoName}`, 60, y); drawText(`기업규모: ${company.size === 'small' ? '중소기업' : '중견/대기업'}`, 300, y); y -= 20;
      drawLine(y); y -= 40;
      drawText('2. 세액공제 계산 내역', 50, y, 12, rgb(0, 0, 0.5)); y -= 30;
      const col1 = 60; const col2 = 200; const col3 = 350; const col4 = 480;
      page.drawRectangle({ x: 50, y: y - 5, width: width - 100, height: 25, color: rgb(0.95, 0.95, 0.95) });
      drawText('구분', col1, y, 10); drawText('증가 인원', col2, y, 10); drawText('1인당 공제액', col3, y, 10); drawText('공제 금액', col4, y, 10); y -= 30;
      const rates = CREDIT_RATES[company.size][company.location];
      drawText('청년 및 취약계층', col1, y); drawText(`${formatNumber(currentResult.youthIncrease)}명`, col2, y); drawText(`${formatCurrency(rates.youth)}`, col3, y); drawText(`${formatCurrency(currentResult.youthAmount)}`, col4, y); y -= 25;
      drawText('일반 근로자', col1, y); drawText(`${formatNumber(currentResult.generalIncrease)}명`, col2, y); drawText(`${formatCurrency(rates.general)}`, col3, y); drawText(`${formatCurrency(currentResult.generalAmount)}`, col4, y); y -= 25;
      drawLine(y + 10); y -= 10;
      drawText('합계 (공제세액)', col1, y, 12, rgb(0,0,0)); drawText(`${formatCurrency(currentResult.totalAmount)}`, col4, y, 12, rgb(0, 0.4, 0.8)); y -= 60;
      drawText('* 본 문서는 추정치이며, 실제 신고 시에는 세무 전문가의 검토가 필요합니다.', 50, y, 9, rgb(0.5, 0.5, 0.5)); y -= 15;
      drawText('* 최저한세 적용 여부 및 사후관리 요건을 반드시 확인하시기 바랍니다.', 50, y, 9, rgb(0.5, 0.5, 0.5));
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url; link.download = `${company.name}_${selectedYear}_세액공제계산서.pdf`;
      document.body.appendChild(link); link.click(); document.body.removeChild(link); URL.revokeObjectURL(url);
    } catch (error) {
      alert('PDF Error: ' + (error as Error).message);
    } finally { setIsGeneratingPdf(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" className="px-2" onClick={onBack}><ArrowLeft size={20} /></Button>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">{company.name}</h1>
            {isDatabaseConnected && <Cloud size={16} className="text-emerald-500" />}
          </div>
          <p className="text-slate-500 text-sm">{company.businessNumber} | {company.ceoName} | {company.size === 'small' ? '중소기업' : '중견/대기업'}</p>
        </div>
        <div className="ml-auto flex gap-2">
          {['input', 'analysis', 'report', 'info'].map((tab) => (
            <button key={tab} onClick={() => setActiveTab(tab as any)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === tab ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'}`}>
              {tab === 'input' && '데이터 입력'} {tab === 'analysis' && '세액공제 분석'} {tab === 'report' && '보고서/서류'} {tab === 'info' && '회사 정보'}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'info' && (
        <Card className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-slate-900">회사 기본 정보</h2>
            {!editMode && (
              <Button onClick={() => { setEditMode(true); setEditForm(company); }}>
                수정
              </Button>
            )}
          </div>

          {editMode ? (
            <form onSubmit={async (e) => {
              e.preventDefault();
              setIsSaving(true);
              try {
                await onUpdateCompany(editForm);
                setEditMode(false);
                alert('회사 정보가 수정되었습니다.');
              } catch (err) {
                alert('수정 실패: ' + (err as Error).message);
              } finally {
                setIsSaving(false);
              }
            }} className="space-y-6">
              <div className="space-y-4">
                <h3 className="font-bold text-slate-800 border-b pb-2">기본 정보</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">상호 (법인명)</label>
                    <input required className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none" value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">사업자등록번호</label>
                    <input required className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none" value={editForm.businessNumber} onChange={e => setEditForm({...editForm, businessNumber: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">대표자 성명</label>
                    <input required className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none" value={editForm.ceoName} onChange={e => setEditForm({...editForm, ceoName: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">업종</label>
                    <input className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none" value={editForm.industry} onChange={e => setEditForm({...editForm, industry: e.target.value})} />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-bold text-slate-800 border-b pb-2">세액공제 판단 정보</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">기업 규모</label>
                    <select className="w-full border rounded-lg p-2 bg-white" value={editForm.size} onChange={e => setEditForm({...editForm, size: e.target.value as CompanySize})}>
                      <option value="small">중소기업</option>
                      <option value="medium">중견기업</option>
                      <option value="large">대기업</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">사업장 소재지</label>
                    <select className="w-full border rounded-lg p-2 bg-white" value={editForm.location} onChange={e => setEditForm({...editForm, location: e.target.value as LocationType})}>
                      <option value="capital">수도권 (서울/인천/경기)</option>
                      <option value="non_capital">비수도권 (지방)</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-3 pt-2">
                  <label className="flex items-center gap-3 p-3 border rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input type="checkbox" className="w-5 h-5 text-blue-600 rounded" checked={editForm.isExcluded} onChange={e => setEditForm({...editForm, isExcluded: e.target.checked})} />
                    <div>
                      <div className="text-sm font-medium text-slate-900">소비성서비스업 해당</div>
                      <div className="text-xs text-slate-500">호텔업, 여관업, 주점업, 오락·유흥업 등</div>
                    </div>
                  </label>
                  <label className="flex items-center gap-3 p-3 border rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input type="checkbox" className="w-5 h-5 text-blue-600 rounded" checked={editForm.isForeignCeo} onChange={e => setEditForm({...editForm, isForeignCeo: e.target.checked})} />
                    <div>
                      <div className="text-sm font-medium text-slate-900">대표자가 외국인임</div>
                      <div className="text-xs text-slate-500">외국인 투자기업 등 (공제 요건 확인 필요)</div>
                    </div>
                  </label>
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t">
                <Button variant="outline" className="flex-1" type="button" onClick={() => { setEditMode(false); setEditForm(company); }}>취소</Button>
                <Button type="submit" className="flex-1" disabled={isSaving}>{isSaving ? '저장 중...' : '저장'}</Button>
              </div>
            </form>
          ) : (
            <div className="space-y-6">
              <div className="space-y-4">
                <h3 className="font-bold text-slate-800 border-b pb-2">기본 정보</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm text-slate-500 mb-1">상호 (법인명)</div>
                    <div className="text-base font-medium text-slate-900">{company.name}</div>
                  </div>
                  <div>
                    <div className="text-sm text-slate-500 mb-1">사업자등록번호</div>
                    <div className="text-base font-medium text-slate-900">{company.businessNumber}</div>
                  </div>
                  <div>
                    <div className="text-sm text-slate-500 mb-1">대표자 성명</div>
                    <div className="text-base font-medium text-slate-900">{company.ceoName}</div>
                  </div>
                  <div>
                    <div className="text-sm text-slate-500 mb-1">업종</div>
                    <div className="text-base font-medium text-slate-900">{company.industry}</div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-bold text-slate-800 border-b pb-2">세액공제 판단 정보</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm text-slate-500 mb-1">기업 규모</div>
                    <div className="text-base font-medium text-slate-900">
                      {company.size === 'small' ? '중소기업' : company.size === 'medium' ? '중견기업' : '대기업'}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-slate-500 mb-1">사업장 소재지</div>
                    <div className="text-base font-medium text-slate-900">
                      {company.location === 'capital' ? '수도권 (서울/인천/경기)' : '비수도권 (지방)'}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-slate-500 mb-1">소비성서비스업 여부</div>
                    <div className="text-base font-medium text-slate-900">
                      {company.isExcluded ? (
                        <Badge variant="danger">해당</Badge>
                      ) : (
                        <Badge variant="success">미해당</Badge>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-slate-500 mb-1">대표자 국적</div>
                    <div className="text-base font-medium text-slate-900">
                      {company.isForeignCeo ? (
                        <Badge variant="warning">외국인</Badge>
                      ) : (
                        <Badge variant="neutral">내국인</Badge>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </Card>
      )}

      {activeTab === 'input' && (
        <div className="space-y-6">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex gap-3">
            <Info className="text-amber-600 shrink-0 mt-0.5" size={20} />
            <div className="text-sm text-amber-800">
              <h4 className="font-bold mb-1">💡 12월에 입사해도 1명으로 계산되나요?</h4>
              <p><strong>아닙니다.</strong> 상시근로자 수는 매월 말일 현재의 인원을 합하여 12(개월)로 나눈 <strong>연평균 인원</strong>을 사용합니다.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-lg flex items-center gap-2"><Calendar size={18} /> 월별 인원 현황</h3>
                <div className="flex gap-2">
                  <select className="appearance-none bg-slate-100 border border-slate-200 text-slate-700 py-2 pl-4 pr-8 rounded-lg font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer" value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))}>
                    {years.map(y => (<option key={y} value={y}>{y}년</option>))}
                  </select>
                  <Button onClick={handleSaveData} disabled={isSaving}>
                     {isSaving ? '저장 중...' : '저장'}
                  </Button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-center">
                  <thead className="bg-slate-50 text-slate-500"><tr><th className="py-2 px-2 border-b">월</th><th className="py-2 px-2 border-b w-1/3">전체 근로자</th><th className="py-2 px-2 border-b w-1/3">청년등 근로자</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {monthlyData.filter(d => d.year === selectedYear).map((data) => (
                      <tr key={data.month}>
                        <td className="py-2 font-medium text-slate-600">{data.month}월</td>
                        <td className="py-1"><input type="number" className="w-full text-center p-1 border rounded bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all tabular-nums" value={data.total} onChange={(e) => { const val = Number(e.target.value); setMonthlyData(prev => prev.map(p => (p.year === selectedYear && p.month === data.month) ? { ...p, total: val } : p)); }} /></td>
                        <td className="py-1"><input type="number" className="w-full text-center p-1 border rounded bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all tabular-nums" value={data.youth} onChange={(e) => { const val = Number(e.target.value); setMonthlyData(prev => prev.map(p => (p.year === selectedYear && p.month === data.month) ? { ...p, youth: val } : p)); }} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 bg-slate-50 p-3 rounded-lg flex justify-between text-sm font-medium"><span>{selectedYear}년 연평균</span><span className="tabular-nums">전체 {formatNumber(calculateAnnual(selectedYear).total)}명 / 청년 {formatNumber(calculateAnnual(selectedYear).youth)}명</span></div>
            </Card>
            <div className="space-y-6">
              <Card className="p-6">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><Calendar size={18} /> {selectedYear - 1}년 (직전연도) 요약</h3>
                <div className="bg-slate-50 p-4 rounded-lg space-y-3">
                  <div className="flex justify-between items-center"><span className="text-slate-600">{selectedYear - 1}년 전체 연평균</span><input type="number" className="w-24 text-right p-1 rounded border tabular-nums bg-white" value={formatNumber(calculateAnnual(selectedYear - 1).total)} readOnly /></div>
                  <div className="flex justify-between items-center"><span className="text-slate-600">{selectedYear - 1}년 청년등 연평균</span><input type="number" className="w-24 text-right p-1 rounded border tabular-nums bg-white" value={formatNumber(calculateAnnual(selectedYear - 1).youth)} readOnly /></div>
                </div>
                <div className="mt-4 pt-4 border-t border-slate-100">
                  <h4 className="font-bold text-sm text-slate-700 mb-2">📊 전년 대비 증감 분석</h4>
                  <div className="grid grid-cols-2 gap-3 text-center">
                     <div className={`p-2 rounded ${currentResult.totalIncrease > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}><div className="text-xs">전체 인원</div><div className="font-bold tabular-nums">{currentResult.totalIncrease > 0 ? '+' : ''}{formatNumber(currentResult.totalIncrease)}명</div></div>
                     <div className={`p-2 rounded ${currentResult.youthIncrease > 0 ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-500'}`}><div className="text-xs">청년등 인원</div><div className="font-bold tabular-nums">{currentResult.youthIncrease > 0 ? '+' : ''}{formatNumber(currentResult.youthIncrease)}명</div></div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      )}
      {activeTab === 'analysis' && (
        <div className="space-y-6">
           <div className="flex items-center justify-between"><h3 className="text-lg font-bold">연도별 세액공제 분석</h3><div className="flex gap-2">{years.map(y => (<button key={y} onClick={() => setSelectedYear(y)} className={`px-3 py-1 rounded text-sm font-medium transition-colors ${selectedYear === y ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 border'}`}>{y}년</button>))}</div></div>
           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="p-6 md:col-span-2">
              <h3 className="font-bold text-lg mb-6 flex items-center gap-2 text-slate-800"><Calculator className="text-blue-600" /> {selectedYear}년 귀속 세액공제 계산</h3>
              <div className="space-y-8">
                <div>
                  <h4 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">2. 공제세액 산출</h4>
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-slate-600 border-b"><tr><th className="px-4 py-2 text-left">구분</th><th className="px-4 py-2 text-right">인원</th><th className="px-4 py-2 text-right">1인당 공제액</th><th className="px-4 py-2 text-right">공제금액</th></tr></thead>
                      <tbody className="divide-y">
                        <tr><td className="px-4 py-3 font-medium text-blue-700">청년 및 취약계층</td><td className="px-4 py-3 text-right tabular-nums">{formatNumber(currentResult.youthIncrease)}명</td><td className="px-4 py-3 text-right text-slate-500 tabular-nums">{formatCurrency(CREDIT_RATES[company.size][company.location].youth)}</td><td className="px-4 py-3 text-right font-bold text-slate-900 tabular-nums">{formatCurrency(currentResult.youthAmount)}</td></tr>
                        <tr><td className="px-4 py-3 font-medium text-emerald-700">일반 근로자</td><td className="px-4 py-3 text-right tabular-nums">{formatNumber(currentResult.generalIncrease)}명</td><td className="px-4 py-3 text-right text-slate-500 tabular-nums">{formatCurrency(CREDIT_RATES[company.size][company.location].general)}</td><td className="px-4 py-3 text-right font-bold text-slate-900 tabular-nums">{formatCurrency(currentResult.generalAmount)}</td></tr>
                        <tr className="bg-slate-50"><td className="px-4 py-3 font-bold text-lg" colSpan={3}>총 공제대상 세액</td><td className="px-4 py-3 text-right font-bold text-xl text-blue-600 tabular-nums">{formatCurrency(currentResult.totalAmount)}</td></tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </Card>
            <div className="space-y-6">
              <Card className="p-6 bg-slate-900 text-white">
                <div className="flex items-start justify-between"><div><h3 className="font-bold text-lg">공제 가능 상태</h3><p className="text-slate-300 text-sm mt-1">{selectedYear}년 귀속분</p></div>{currentResult.isEligible ? (<CheckCircle2 className="text-emerald-400" size={24} />) : (<XCircle className="text-rose-400" size={24} />)}</div>
                <div className="mt-6"><div className="text-3xl font-bold tabular-nums text-emerald-400">{formatCurrency(currentResult.totalAmount)}</div></div>
              </Card>
              <Card className="p-6"><h3 className="font-bold text-slate-800 mb-4">다음 단계</h3><Button variant="primary" className="w-full" onClick={() => setActiveTab('report')}><FileText size={16} /> 보고서 생성으로 이동</Button></Card>
            </div>
           </div>
        </div>
      )}
      {activeTab === 'report' && (
        <div className="flex flex-col items-center justify-center py-20 bg-white border border-slate-200 rounded-xl border-dashed">
          <FileText size={48} className="text-slate-300 mb-4" />
          <h3 className="text-lg font-bold text-slate-700">보고서 생성</h3>
          <p className="text-slate-500 mb-6 text-center max-w-md">현재 선택된 <strong>{selectedYear}년</strong> 데이터를 기준으로<br/>통합고용세액공제 계산 보고서를 생성합니다.</p>
          <div className="flex gap-4">
            <Button onClick={generatePDF} disabled={isGeneratingPdf}>{isGeneratingPdf ? <Loader2 className="animate-spin" size={16} /> : <Download size={16} />}{isGeneratingPdf ? '생성 중...' : 'PDF 다운로드'}</Button>
            <Button variant="outline" onClick={() => window.print()}>인쇄하기</Button>
          </div>
          <div className="mt-8 flex gap-2">{years.map(y => (<button key={y} onClick={() => setSelectedYear(y)} className={`text-xs px-2 py-1 rounded ${selectedYear === y ? 'bg-slate-200 font-bold' : 'text-slate-400 hover:bg-slate-100'}`}>{y}년 데이터로 변경</button>))}</div>
        </div>
      )}
    </div>
  );
};

// 4. User Management (Admin only)
const UserManagement = ({ currentUser, users, onUpdateUsers, onRefreshUsers }: { currentUser: User, users: User[], onUpdateUsers: (users: User[]) => void, onRefreshUsers: () => Promise<void> }) => {
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({ name: '', email: '', password: '123456', role: 'staff' as 'admin' | 'staff' });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (currentUser.role !== 'admin') {
    return (
      <div className="p-8 text-center">
        <h2 className="text-xl font-bold text-red-600">접근 권한 없음</h2>
        <p className="mt-2 text-slate-600">관리자만 접근 가능합니다</p>
      </div>
    );
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) {
      alert('이름을 입력해주세요');
      return;
    }
    if (formData.password.length !== 6) {
      alert('비밀번호는 6자리여야 합니다');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const userData: CreateUserDto = {
        name: formData.name,
        password: formData.password,
        role: formData.role
      };
      await createUserDB(userData);
      await onRefreshUsers();
      setFormData({ name: '', email: '', password: '123456', role: 'staff' });
      setShowForm(false);
      console.log('✅ 사용자 생성됨:', formData.name);
    } catch (err: any) {
      setError(err.message);
      console.error('사용자 생성 실패:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditUser = (user: User) => {
    setEditingUser(user);
    setFormData({ name: user.name, email: '', password: '123456', role: user.role });
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    if (!formData.name) {
      alert('이름을 입력해주세요');
      return;
    }
    if (formData.password.length !== 6) {
      alert('비밀번호는 6자리여야 합니다');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      await updateUserDB(editingUser.id, { name: formData.name, role: formData.role, password: formData.password });
      await onRefreshUsers();
      setEditingUser(null);
      setFormData({ name: '', email: '', password: '123456', role: 'staff' });
      console.log('✅ 사용자 수정됨:', formData.name);
    } catch (err: any) {
      setError(err.message);
      console.error('사용자 수정 실패:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (userId === currentUser.id) {
      alert('자기 자신은 삭제할 수 없습니다');
      return;
    }
    if (!confirm('정말로 이 사용자를 삭제하시겠습니까?')) {
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      await deleteUserDB(userId, currentUser.id);
      await onRefreshUsers();
      console.log('✅ 사용자 삭제됨');
    } catch (err: any) {
      setError(err.message);
      console.error('사용자 삭제 실패:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-slate-900">사용자 관리</h1>
        <Button onClick={() => setShowForm(!showForm)} disabled={isLoading}>
          {showForm ? '취소' : '신규 사용자 추가'}
        </Button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-600 p-4 rounded-lg">
          {error}
        </div>
      )}

      {showForm && (
        <Card className="p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-4">신규 사용자 추가</h3>
          <form onSubmit={handleCreateUser} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">이름</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">이메일 (선택)</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="선택 사항"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">비밀번호 (6자리)</label>
                <input
                  type="text"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  maxLength={6}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">역할</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as 'admin' | 'staff' })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                >
                  <option value="staff">담당자</option>
                  <option value="admin">관리자</option>
                </select>
              </div>
            </div>
            <Button type="submit" disabled={isLoading}>{isLoading ? '생성 중...' : '생성'}</Button>
          </form>
        </Card>
      )}

      {editingUser && (
        <Card className="p-6 border-2 border-blue-500">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-slate-900">사용자 수정: {editingUser.name}</h3>
            <button
              onClick={() => {
                setEditingUser(null);
                setFormData({ name: '', email: '', password: '123456', role: 'staff' });
              }}
              className="text-slate-400 hover:text-slate-600"
            >
              ✕
            </button>
          </div>
          <form onSubmit={handleUpdateUser} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">이름</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">이메일 (선택)</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="선택 사항"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">비밀번호 (6자리)</label>
                <input
                  type="text"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  maxLength={6}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">역할</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as 'admin' | 'staff' })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                >
                  <option value="staff">담당자</option>
                  <option value="admin">관리자</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <Button type="submit">저장</Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setEditingUser(null);
                  setFormData({ name: '', email: '', password: '123456', role: 'staff' });
                }}
              >
                취소
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">이름</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">역할</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">작업</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-200">
            {users.map(user => (
              <tr key={user.id}>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{user.name}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  {user.role === 'admin' ? (
                    <Badge variant="indigo">관리자</Badge>
                  ) : (
                    <Badge variant="neutral">담당자</Badge>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm space-x-2">
                  <button
                    onClick={() => handleEditUser(user)}
                    className="px-3 py-1 rounded text-sm font-medium bg-blue-50 text-blue-600 hover:bg-blue-100"
                  >
                    수정
                  </button>
                  <button
                    onClick={() => handleDeleteUser(user.id)}
                    disabled={user.id === currentUser.id}
                    className={`px-3 py-1 rounded text-sm font-medium ${
                      user.id === currentUser.id
                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        : 'bg-red-50 text-red-600 hover:bg-red-100'
                    }`}
                  >
                    삭제
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
};

// 5. Register Company Form
const RegisterCompany = ({ user, onSave, onCancel }: { user: User, onSave: (c: Company) => Promise<void>, onCancel: () => void }) => {
  const [form, setForm] = useState<Partial<Company>>({ size: 'small', location: 'capital', isExcluded: false, isForeignCeo: false });
  const [loading, setLoading] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await onSave({
      id: Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
      ownerId: user.id,
      ...form as Company
    });
    setLoading(false);
  };
  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6 text-slate-900">새로운 거래처 등록</h1>
      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <h3 className="font-bold text-slate-800 border-b pb-2">기본 정보</h3>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="block text-sm font-medium text-slate-700 mb-1">상호 (법인명)</label><input required className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none" value={form.name || ''} onChange={e => setForm({...form, name: e.target.value})} placeholder="(주)회사명" /></div>
              <div><label className="block text-sm font-medium text-slate-700 mb-1">사업자등록번호</label><input required className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none" value={form.businessNumber || ''} onChange={e => setForm({...form, businessNumber: e.target.value})} placeholder="000-00-00000" /></div>
              <div><label className="block text-sm font-medium text-slate-700 mb-1">대표자 성명</label><input required className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none" value={form.ceoName || ''} onChange={e => setForm({...form, ceoName: e.target.value})} /></div>
              <div><label className="block text-sm font-medium text-slate-700 mb-1">업종</label><input className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none" value={form.industry || ''} onChange={e => setForm({...form, industry: e.target.value})} /></div>
            </div>
          </div>
          <div className="space-y-4">
            <h3 className="font-bold text-slate-800 border-b pb-2">세액공제 판단 정보</h3>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="block text-sm font-medium text-slate-700 mb-1">기업 규모</label><select className="w-full border rounded-lg p-2 bg-white" value={form.size} onChange={e => setForm({...form, size: e.target.value as CompanySize})}><option value="small">중소기업</option><option value="medium">중견기업</option><option value="large">대기업</option></select></div>
              <div><label className="block text-sm font-medium text-slate-700 mb-1">사업장 소재지</label><select className="w-full border rounded-lg p-2 bg-white" value={form.location} onChange={e => setForm({...form, location: e.target.value as LocationType})}><option value="capital">수도권 (서울/인천/경기)</option><option value="non_capital">비수도권 (지방)</option></select></div>
            </div>
            <div className="space-y-3 pt-2">
              <label className="flex items-center gap-3 p-3 border rounded-lg hover:bg-slate-50 cursor-pointer"><input type="checkbox" className="w-5 h-5 text-blue-600 rounded" checked={form.isExcluded} onChange={e => setForm({...form, isExcluded: e.target.checked})} /><div><div className="text-sm font-medium text-slate-900">소비성서비스업 해당</div><div className="text-xs text-slate-500">호텔업, 여관업, 주점업, 오락·유흥업 등</div></div></label>
              <label className="flex items-center gap-3 p-3 border rounded-lg hover:bg-slate-50 cursor-pointer"><input type="checkbox" className="w-5 h-5 text-blue-600 rounded" checked={form.isForeignCeo} onChange={e => setForm({...form, isForeignCeo: e.target.checked})} /><div><div className="text-sm font-medium text-slate-900">대표자가 외국인임</div><div className="text-xs text-slate-500">외국인 투자기업 등 (공제 요건 확인 필요)</div></div></label>
            </div>
          </div>
          <div className="flex gap-3 pt-4 border-t">
            <Button variant="outline" className="flex-1" onClick={onCancel}>취소</Button>
            <Button type="submit" className="flex-1" disabled={loading}>{loading ? '등록 중...' : '등록하기'}</Button> 
          </div>
        </form>
      </Card>
    </div>
  );
};

// --- Main App Container ---

const App = () => {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<'dashboard' | 'register' | 'detail' | 'check' | 'users'>('dashboard');
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null);
  const [companies, setCompanies] = useState<Company[]>(MOCK_COMPANIES);
  const [users, setUsers] = useState<User[]>(MOCK_USERS);
  const [isLoadingDB, setIsLoadingDB] = useState(false);

  // Sync with Supabase if connected
  const fetchCompanies = async () => {
    if (!isDatabaseConnected) return;
    setIsLoadingDB(true);
    try {
      const userId = user?.role === 'admin' ? undefined : user?.id;
      const dbCompanies = await getCompanies(userId);
      setCompanies(dbCompanies);
    } catch (e) {
      console.error("Supabase Fetch Error:", e);
      alert('데이터 조회 실패: ' + (e as Error).message);
    } finally {
      setIsLoadingDB(false);
    }
  };

  const fetchUsersFromDB = async () => {
    try {
      const dbUsers = await getUsers();
      setUsers(dbUsers);
    } catch (e) {
      console.error("Users Fetch Error:", e);
      // 에러 시 MOCK 데이터 유지
    }
  };

  useEffect(() => {
    if (isDatabaseConnected && user) {
      fetchCompanies();
      fetchUsersFromDB();
    }
  }, [isDatabaseConnected, user]);

  const handleNavigate = (target: string, id?: string) => {
    if (id) setSelectedCompanyId(id);
    setView(target as any);
  };

  const handleRegister = async (newCompany: Company) => {
    if (isDatabaseConnected) {
      try {
        const { id, createdAt, ...data } = newCompany;
        await createCompany(data);
        await fetchCompanies(); // Refresh
      } catch (e) {
        console.error("Company creation error:", e);
        alert('회사 등록 실패: ' + (e as Error).message);
        return;
      }
    } else {
      setCompanies([...companies, newCompany]);
    }
    setView('dashboard');
  };

  const handleUpdateMonthlyData = async (id: string, data: MonthlyCount[]) => {
    if (isDatabaseConnected) {
      try {
        await upsertMonthlyData(id, data);
        await fetchCompanies();
      } catch (e) {
        console.error("Monthly data update error:", e);
        throw e; // 상위로 에러 전파
      }
    } else {
       setCompanies(prev => prev.map(c => c.id === id ? { ...c, monthlyData: data } : c));
    }
  };

  const handleUpdateCompany = async (updated: Company) => {
    if (isDatabaseConnected) {
      try {
        const { id, createdAt, ownerId, monthlyData, ...updates } = updated;
        await updateCompany(id, updates);
        await fetchCompanies();
      } catch (e) {
        console.error("Company update error:", e);
        throw e; // 상위로 에러 전파
      }
    } else {
       setCompanies(prev => prev.map(c => c.id === updated.id ? updated : c));
    }
  };

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
    setView('dashboard');
  };

  const selectedCompany = companies.find(c => c.id === selectedCompanyId);

  // Auth Guard
  if (!user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen flex bg-slate-50 font-sans text-slate-900">
      {/* Sidebar (same as before) */}
      <aside className="w-64 bg-slate-700 text-slate-200 flex-shrink-0 hidden md:flex flex-col">
        <div className="p-6">
          <div className="flex items-center gap-2 text-white font-bold text-xl">
            <Calculator className="text-blue-400" />
            <span>TaxMaster</span>
          </div>
          <p className="text-xs text-slate-300 mt-1">통합고용세액공제 관리</p>
        </div>
        <nav className="flex-1 px-3 space-y-1">
          <button onClick={() => handleNavigate('dashboard')} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${view === 'dashboard' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-200 hover:bg-slate-600'}`}>
            <LayoutDashboard size={18} /> 처음 화면
          </button>
          <button onClick={() => handleNavigate('check')} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${view === 'check' ? 'bg-blue-600 text-white' : 'text-slate-200 hover:bg-slate-600'}`}>
            <CheckCircle2 size={18} /> 자격 확인후 회사등록
          </button>
          {user && user.role === 'admin' && (
            <button onClick={() => handleNavigate('users')} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${view === 'users' ? 'bg-blue-600 text-white' : 'text-slate-200 hover:bg-slate-600'}`}>
              <UserIcon size={18} /> 회원 관리
            </button>
          )}
        </nav>
        <div className="p-4 border-t border-slate-600">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center shrink-0"><UserIcon size={14} className="text-slate-200" /></div>
            <div className="text-sm overflow-hidden"><div className="text-white font-medium truncate">{user.name}</div><div className="text-xs text-slate-300 flex items-center gap-1">{user.role === 'admin' ? (<><ShieldCheck size={10} /> 관리자</>) : ('담당자')}</div></div>
            <button onClick={() => { setUser(null); setView('dashboard'); }} className="ml-auto text-slate-300 hover:text-white transition-colors" title="로그아웃"><LogOut size={16} /></button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="h-14 border-b border-slate-200 bg-white flex items-center justify-between px-6 md:hidden">
          <div className="font-bold">TaxMaster</div>
          <Button variant="ghost" onClick={() => setUser(null)}><LogOut size={20} /></Button>
        </header>

        <div className="flex-1 overflow-auto p-4 md:p-8">
          <div className="max-w-7xl mx-auto">
            {isLoadingDB && <div className="text-center py-4"><Loader2 className="animate-spin inline mr-2" /> 클라우드 데이터 동기화 중...</div>}
            
            {view === 'dashboard' && (
              <Dashboard user={user} companies={companies} onNavigate={handleNavigate} refresh={fetchCompanies} />
            )}
            {view === 'register' && (
              <RegisterCompany user={user} onSave={handleRegister} onCancel={() => handleNavigate('dashboard')} />
            )}
            {view === 'check' && (
              <EligibilityCheck onComplete={(eligible, details) => { 
                console.log('자격 확인 결과:', details);
                handleNavigate('register'); 
              }} />
            )}
            {view === 'detail' && selectedCompany && (
              <CompanyDetail company={selectedCompany} onBack={() => handleNavigate('dashboard')} onUpdateData={handleUpdateMonthlyData} onUpdateCompany={handleUpdateCompany} />
            )}
            {view === 'users' && (
              <UserManagement currentUser={user} users={users} onUpdateUsers={setUsers} onRefreshUsers={fetchUsersFromDB} />
            )}
          </div>
        </div>
      </main>
      
      {/* Firebase Config Modal for logged in users who want to switch later (Optional, currently only on login) */}
    </div>
  );
};

// Mount
const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<App />);
}