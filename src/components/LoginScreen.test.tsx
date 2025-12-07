import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { LoginScreen } from './LoginScreen';

describe('LoginScreen 컴포넌트', () => {
  it('로그인 폼이 렌더링됨', () => {
    const mockOnLogin = vi.fn();
    render(<LoginScreen onLoginSuccess={mockOnLogin} />);

    expect(screen.getByLabelText(/이름/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/비밀번호/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /로그인/i })).toBeInTheDocument();
  });

  it('올바른 정보로 로그인 성공', async () => {
    const mockOnLogin = vi.fn();
    render(<LoginScreen onLoginSuccess={mockOnLogin} />);

    const nameInput = screen.getByLabelText(/이름/i);
    const passwordInput = screen.getByLabelText(/비밀번호/i);
    const submitButton = screen.getByRole('button', { name: /로그인/i });

    fireEvent.change(nameInput, { target: { value: '김관리' } });
    fireEvent.change(passwordInput, { target: { value: '123456' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockOnLogin).toHaveBeenCalledWith(
        expect.objectContaining({
          name: '김관리'
        })
      );
    });
  });

  it('잘못된 비밀번호로 로그인 실패 시 에러 메시지 표시', async () => {
    const mockOnLogin = vi.fn();
    render(<LoginScreen onLoginSuccess={mockOnLogin} />);

    const nameInput = screen.getByLabelText(/이름/i);
    const passwordInput = screen.getByLabelText(/비밀번호/i);
    const submitButton = screen.getByRole('button', { name: /로그인/i });

    fireEvent.change(nameInput, { target: { value: '김관리' } });
    fireEvent.change(passwordInput, { target: { value: '999999' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/비밀번호가 일치하지 않습니다/i)).toBeInTheDocument();
    });

    expect(mockOnLogin).not.toHaveBeenCalled();
  });

  it('존재하지 않는 사용자로 로그인 실패 시 에러 메시지 표시', async () => {
    const mockOnLogin = vi.fn();
    render(<LoginScreen onLoginSuccess={mockOnLogin} />);

    const nameInput = screen.getByLabelText(/이름/i);
    const passwordInput = screen.getByLabelText(/비밀번호/i);
    const submitButton = screen.getByRole('button', { name: /로그인/i });

    fireEvent.change(nameInput, { target: { value: '없는사람' } });
    fireEvent.change(passwordInput, { target: { value: '123456' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/등록되지 않은 사용자입니다/i)).toBeInTheDocument();
    });

    expect(mockOnLogin).not.toHaveBeenCalled();
  });

  it('비밀번호는 최대 6자리까지만 입력 가능', () => {
    const mockOnLogin = vi.fn();
    render(<LoginScreen onLoginSuccess={mockOnLogin} />);

    const passwordInput = screen.getByLabelText(/비밀번호/i) as HTMLInputElement;

    expect(passwordInput.maxLength).toBe(6);
  });
});
