import { PDFDocument, rgb, StandardFonts, PDFFont } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import type { Company, TaxCreditResult } from '../types';

// 한글 및 비ASCII 문자를 제거하는 함수
function sanitizeTextForPDF(text: string): string {
  // ASCII 문자만 남기고 나머지는 제거 (공백, 숫자, 알파벳, 기본 특수문자만 유지)
  return text.replace(/[^\x00-\x7F]/g, '');
}

// 한글 폰트 로드 함수 (폰트 파일이 없으면 표준 폰트 사용)
async function loadKoreanFont(pdfDoc: PDFDocument): Promise<PDFFont> {
  try {
    // fontkit 등록
    pdfDoc.registerFontkit(fontkit);

    // 한글 폰트 파일 로드 시도 (public/fonts/NanumGothic.ttf 등)
    // 실제 프로덕션에서는 폰트 파일을 번들링하거나 CDN에서 가져와야 함
    // 현재는 표준 폰트로 폴백
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    return font;
  } catch (error) {
    // 한글 폰트 로드 실패 시 표준 폰트 사용
    return await pdfDoc.embedFont(StandardFonts.Helvetica);
  }
}

export async function generateCompanyPDF(
  company: Company,
  taxCreditResults?: TaxCreditResult[]
): Promise<Uint8Array> {
  // PDF 문서 생성
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595, 842]); // A4 크기

  // 폰트 로드 (한글 지원)
  const font = await loadKoreanFont(pdfDoc);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const { width, height } = page.getSize();
  let yPosition = height - 50;

  // 제목 (영문 - 한글은 표준 폰트에서 지원 안됨)
  page.drawText('Tax Credit Report', {
    x: 50,
    y: yPosition,
    size: 20,
    font: boldFont,
    color: rgb(0, 0, 0)
  });

  yPosition -= 40;

  // 회사 기본 정보
  page.drawText('Company Information', {
    x: 50,
    y: yPosition,
    size: 14,
    font: boldFont,
    color: rgb(0, 0, 0)
  });

  yPosition -= 25;

  const sizeLabels: Record<string, string> = {
    small: 'Small',
    medium: 'Medium',
    large: 'Large'
  };

  const locationLabels: Record<string, string> = {
    capital: 'Capital Area',
    non_capital: 'Non-Capital Area'
  };

  const companyInfo = [
    `Company Name: ${company.name}`,
    `Business Number: ${company.businessNumber}`,
    `CEO: ${company.ceoName}`,
    `Industry: ${company.industry}`,
    `Size: ${sizeLabels[company.size] || company.size}`,
    `Location: ${locationLabels[company.location] || company.location}`,
    `Created: ${company.createdAt}`
  ];

  for (const info of companyInfo) {
    page.drawText(sanitizeTextForPDF(info), {
      x: 50,
      y: yPosition,
      size: 10,
      font,
      color: rgb(0, 0, 0)
    });
    yPosition -= 15;
  }

  // 월별 직원 수 테이블 추가
  if (company.monthlyData && company.monthlyData.length > 0) {
    yPosition -= 20;

    page.drawText('Monthly Employee Data', {
      x: 50,
      y: yPosition,
      size: 14,
      font: boldFont,
      color: rgb(0, 0, 0)
    });

    yPosition -= 25;

    // 테이블 헤더
    const tableX = 50;
    const colWidth = 120;

    page.drawText('Date', {
      x: tableX,
      y: yPosition,
      size: 10,
      font: boldFont,
      color: rgb(0, 0, 0)
    });

    page.drawText('Total Employees', {
      x: tableX + colWidth,
      y: yPosition,
      size: 10,
      font: boldFont,
      color: rgb(0, 0, 0)
    });

    page.drawText('Youth Employees', {
      x: tableX + colWidth * 2,
      y: yPosition,
      size: 10,
      font: boldFont,
      color: rgb(0, 0, 0)
    });

    yPosition -= 5;

    // 테이블 헤더 밑줄
    page.drawLine({
      start: { x: tableX, y: yPosition },
      end: { x: tableX + colWidth * 3, y: yPosition },
      thickness: 1,
      color: rgb(0, 0, 0)
    });

    yPosition -= 15;

    // 테이블 데이터
    for (const data of company.monthlyData) {
      page.drawText(`${data.year}-${String(data.month).padStart(2, '0')}`, {
        x: tableX,
        y: yPosition,
        size: 9,
        font,
        color: rgb(0, 0, 0)
      });

      page.drawText(`${data.total}`, {
        x: tableX + colWidth,
        y: yPosition,
        size: 9,
        font,
        color: rgb(0, 0, 0)
      });

      page.drawText(`${data.youth}`, {
        x: tableX + colWidth * 2,
        y: yPosition,
        size: 9,
        font,
        color: rgb(0, 0, 0)
      });

      yPosition -= 12;
    }

    yPosition -= 10;
  }

  // 세금 공제 계산 결과 추가 (한글 레이블)
  if (taxCreditResults && taxCreditResults.length > 0) {
    yPosition -= 20;

    page.drawText('Tax Credit Results', {
      x: 50,
      y: yPosition,
      size: 14,
      font: boldFont,
      color: rgb(0, 0, 0)
    });

    yPosition -= 25;

    for (const result of taxCreditResults) {
      const resultInfo = [
        `Year: ${result.year}`,
        `Total Increase: ${result.totalIncrease} employees`,
        `Youth Increase: ${result.youthIncrease} employees`,
        `General Increase: ${result.generalIncrease} employees`,
        `Youth Amount: ${result.youthAmount.toLocaleString()} KRW`,
        `General Amount: ${result.generalAmount.toLocaleString()} KRW`,
        `Total Amount: ${result.totalAmount.toLocaleString()} KRW`
      ];

      for (const info of resultInfo) {
        page.drawText(info, {
          x: 50,
          y: yPosition,
          size: 10,
          font,
          color: rgb(0, 0, 0)
        });
        yPosition -= 15;
      }

      yPosition -= 10; // 결과 간 간격
    }

    // 연도별 요약 섹션
    if (taxCreditResults.length > 1) {
      yPosition -= 20;

      page.drawText('Annual Summary', {
        x: 50,
        y: yPosition,
        size: 14,
        font: boldFont,
        color: rgb(0, 0, 0)
      });

      yPosition -= 25;

      // 총 공제액 계산
      const totalCreditAmount = taxCreditResults.reduce(
        (sum, result) => sum + result.totalAmount,
        0
      );

      page.drawText(
        `Total Credits (${taxCreditResults.length} years):`,
        {
          x: 50,
          y: yPosition,
          size: 11,
          font: boldFont,
          color: rgb(0, 0, 0)
        }
      );

      yPosition -= 20;

      page.drawText(`${totalCreditAmount.toLocaleString()} KRW`, {
        x: 70,
        y: yPosition,
        size: 12,
        font: boldFont,
        color: rgb(0.2, 0.2, 0.8)
      });

      yPosition -= 20;

      // 각 연도별 요약
      for (const result of taxCreditResults) {
        page.drawText(`${result.year}: ${result.totalAmount.toLocaleString()} KRW`, {
          x: 70,
          y: yPosition,
          size: 9,
          font,
          color: rgb(0, 0, 0)
        });
        yPosition -= 12;
      }
    }
  }

  // PDF 바이트 반환
  const pdfBytes = await pdfDoc.save();
  return pdfBytes;
}
