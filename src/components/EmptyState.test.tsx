import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { EmptyState } from './EmptyState';

describe('EmptyState 컴포넌트', () => {
  it('빈 데이터 상태 처리 (회사 없음)', () => {
    // Given: 회사가 없는 상태
    // When: EmptyState 렌더링
    render(
      <EmptyState
        message="등록된 회사가 없습니다"
        description="새 회사를 추가하여 시작하세요"
      />
    );

    // Then: 빈 상태 메시지가 표시됨
    expect(screen.getByText('등록된 회사가 없습니다')).toBeInTheDocument();
    expect(screen.getByText('새 회사를 추가하여 시작하세요')).toBeInTheDocument();
  });

  it('빈 데이터 상태 처리 (직원 데이터 없음)', () => {
    // Given: 직원 데이터가 없는 상태
    // When: EmptyState 렌더링
    render(
      <EmptyState
        message="월별 직원 데이터가 없습니다"
        description="직원 수를 입력하여 세금 공제를 계산하세요"
      />
    );

    // Then: 빈 상태 메시지가 표시됨
    expect(screen.getByText('월별 직원 데이터가 없습니다')).toBeInTheDocument();
    expect(screen.getByText('직원 수를 입력하여 세금 공제를 계산하세요')).toBeInTheDocument();
  });

  it('액션 버튼 클릭', () => {
    // Given: 액션이 있는 빈 상태
    const mockOnClick = vi.fn();

    // When: EmptyState 렌더링
    render(
      <EmptyState
        message="등록된 회사가 없습니다"
        action={{
          label: '회사 추가',
          onClick: mockOnClick
        }}
      />
    );

    // Then: 액션 버튼이 표시됨
    const actionButton = screen.getByRole('button', { name: '회사 추가' });
    expect(actionButton).toBeInTheDocument();

    // When: 버튼 클릭
    fireEvent.click(actionButton);

    // Then: 콜백이 호출됨
    expect(mockOnClick).toHaveBeenCalled();
  });
});
