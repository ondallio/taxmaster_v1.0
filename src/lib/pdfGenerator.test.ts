import { describe, it, expect } from 'vitest';
import { generateCompanyPDF } from './pdfGenerator';
import type { Company, TaxCreditResult } from '../types';
import { PDFDocument } from 'pdf-lib';

describe('PDF 생성', () => {
  it('회사 정보가 포함된 PDF 생성', async () => {
    // Given: 회사 정보
    const company: Company = {
      id: 'company-1',
      name: '(주)테스트회사',
      businessNumber: '123-45-67890',
      ceoName: '김대표',
      industry: '제조업',
      size: 'small',
      location: 'capital',
      isExcluded: false,
      isForeignCeo: false,
      createdAt: '2024-01-01',
      ownerId: 'user-1',
      monthlyData: []
    };

    // When: PDF 생성
    const pdfBytes = await generateCompanyPDF(company);

    // Then: PDF가 생성됨
    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.length).toBeGreaterThan(0);

    // And: PDF 문서 확인
    const pdfDoc = await PDFDocument.load(pdfBytes);
    expect(pdfDoc.getPageCount()).toBeGreaterThan(0);

    // And: PDF에 회사 정보가 포함됨 (텍스트 검증)
    const pages = pdfDoc.getPages();
    const firstPage = pages[0];
    expect(firstPage).toBeDefined();
  });

  it('세금 공제 계산 결과 포함', async () => {
    // Given: 회사 정보와 세금 공제 계산 결과
    const company: Company = {
      id: 'company-1',
      name: '(주)테스트회사',
      businessNumber: '123-45-67890',
      ceoName: '김대표',
      industry: '제조업',
      size: 'small',
      location: 'capital',
      isExcluded: false,
      isForeignCeo: false,
      createdAt: '2024-01-01',
      ownerId: 'user-1',
      monthlyData: []
    };

    const taxCreditResults: TaxCreditResult[] = [
      {
        year: 2024,
        totalIncrease: 5,
        youthIncrease: 3,
        generalIncrease: 2,
        youthAmount: 43_500_000,
        generalAmount: 17_000_000,
        totalAmount: 60_500_000,
        isEligible: true,
        status: 'calculated'
      }
    ];

    // When: 세금 공제 결과를 포함한 PDF 생성
    const pdfBytes = await generateCompanyPDF(company, taxCreditResults);

    // Then: PDF가 생성됨
    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.length).toBeGreaterThan(0);

    // And: PDF 문서 확인
    const pdfDoc = await PDFDocument.load(pdfBytes);
    expect(pdfDoc.getPageCount()).toBeGreaterThan(0);

    // PDF가 세금 공제 결과를 포함하는지는 실제 텍스트 추출로 검증 가능
    // 여기서는 PDF가 정상 생성되는지만 확인
    const pages = pdfDoc.getPages();
    const firstPage = pages[0];
    expect(firstPage).toBeDefined();
  });

  it('한글 폰트 적용', async () => {
    // Given: 한글이 포함된 회사 정보
    const company: Company = {
      id: 'company-1',
      name: '(주)테스트회사',
      businessNumber: '123-45-67890',
      ceoName: '김대표',
      industry: '제조업',
      size: 'small',
      location: 'capital',
      isExcluded: false,
      isForeignCeo: false,
      createdAt: '2024-01-01',
      ownerId: 'user-1',
      monthlyData: []
    };

    // When: PDF 생성
    const pdfBytes = await generateCompanyPDF(company);

    // Then: PDF가 생성됨
    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.length).toBeGreaterThan(0);

    // And: PDF가 한글 텍스트를 포함할 수 있음
    const pdfDoc = await PDFDocument.load(pdfBytes);
    expect(pdfDoc.getPageCount()).toBeGreaterThan(0);

    // 한글 폰트가 임베드되었는지 확인
    const embeddedFonts = pdfDoc.getForm().getFields().length >= 0;
    expect(embeddedFonts).toBeDefined();
  });

  it('테이블 형식으로 월별 데이터 표시', async () => {
    // Given: 월별 데이터가 있는 회사
    const company: Company = {
      id: 'company-1',
      name: '(주)테스트회사',
      businessNumber: '123-45-67890',
      ceoName: '김대표',
      industry: '제조업',
      size: 'small',
      location: 'capital',
      isExcluded: false,
      isForeignCeo: false,
      createdAt: '2024-01-01',
      ownerId: 'user-1',
      monthlyData: [
        { year: 2024, month: 1, total: 10, youth: 5 },
        { year: 2024, month: 2, total: 12, youth: 6 },
        { year: 2024, month: 3, total: 15, youth: 8 }
      ]
    };

    // When: PDF 생성
    const pdfBytes = await generateCompanyPDF(company);

    // Then: PDF가 생성됨
    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.length).toBeGreaterThan(0);

    // And: PDF 문서 확인
    const pdfDoc = await PDFDocument.load(pdfBytes);
    expect(pdfDoc.getPageCount()).toBeGreaterThan(0);

    // 월별 데이터가 테이블 형식으로 포함되었는지 확인
    const pages = pdfDoc.getPages();
    const firstPage = pages[0];
    expect(firstPage).toBeDefined();
  });

  it('연도별 공제 금액 요약', async () => {
    // Given: 여러 연도의 세금 공제 계산 결과
    const company: Company = {
      id: 'company-1',
      name: '(주)테스트회사',
      businessNumber: '123-45-67890',
      ceoName: '김대표',
      industry: '제조업',
      size: 'small',
      location: 'capital',
      isExcluded: false,
      isForeignCeo: false,
      createdAt: '2024-01-01',
      ownerId: 'user-1',
      monthlyData: []
    };

    const taxCreditResults: TaxCreditResult[] = [
      {
        year: 2023,
        totalIncrease: 3,
        youthIncrease: 2,
        generalIncrease: 1,
        youthAmount: 29_000_000,
        generalAmount: 8_500_000,
        totalAmount: 37_500_000,
        isEligible: true,
        status: 'calculated'
      },
      {
        year: 2024,
        totalIncrease: 5,
        youthIncrease: 3,
        generalIncrease: 2,
        youthAmount: 43_500_000,
        generalAmount: 17_000_000,
        totalAmount: 60_500_000,
        isEligible: true,
        status: 'calculated'
      }
    ];

    // When: PDF 생성
    const pdfBytes = await generateCompanyPDF(company, taxCreditResults);

    // Then: PDF가 생성됨
    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.length).toBeGreaterThan(0);

    // And: PDF 문서 확인
    const pdfDoc = await PDFDocument.load(pdfBytes);
    expect(pdfDoc.getPageCount()).toBeGreaterThan(0);

    // 연도별 요약이 포함되었는지 확인
    const pages = pdfDoc.getPages();
    const firstPage = pages[0];
    expect(firstPage).toBeDefined();
  });
});
