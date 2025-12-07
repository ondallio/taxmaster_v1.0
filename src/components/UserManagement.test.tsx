import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import UserManagement from './UserManagement';
import * as userManagementLib from '../lib/userManagement';

vi.mock('../lib/userManagement');

describe('UserManagement', () => {
  const mockCurrentUser = {
    id: 'user-1',
    name: '김관리',
    password: '123456',
    role: 'admin' as const,
    createdAt: '2024-01-01'
  };

  const mockUsers = [
    { id: 'user-1', name: '김관리', role: 'admin', created_at: '2024-01-01' },
    { id: 'user-2', name: '이담당', role: 'staff', created_at: '2024-01-01' },
    { id: 'user-3', name: '박담당', role: 'staff', created_at: '2024-01-01' }
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(userManagementLib.getUsers).mockResolvedValue(mockUsers as any);
  });

  it('사용자 목록 렌더링', async () => {
    // When: 컴포넌트 렌더링
    render(<UserManagement currentUser={mockCurrentUser} />);

    // Then: 사용자 목록 표시
    await waitFor(() => {
      expect(screen.getByText('김관리')).toBeInTheDocument();
      expect(screen.getByText('이담당')).toBeInTheDocument();
      expect(screen.getByText('박담당')).toBeInTheDocument();
    });
  });

  it('admin 역할 표시', async () => {
    // When: 컴포넌트 렌더링
    render(<UserManagement currentUser={mockCurrentUser} />);

    // Then: admin 역할 표시
    await waitFor(() => {
      expect(screen.getByText('관리자')).toBeInTheDocument();
    });
  });

  it('staff 역할 표시', async () => {
    // When: 컴포넌트 렌더링
    render(<UserManagement currentUser={mockCurrentUser} />);

    // Then: staff 역할 표시
    await waitFor(() => {
      const staffElements = screen.getAllByText('담당자');
      expect(staffElements.length).toBe(2);
    });
  });

  it('신규 사용자 추가 버튼 렌더링', async () => {
    // When: 컴포넌트 렌더링
    render(<UserManagement currentUser={mockCurrentUser} />);

    // Then: 추가 버튼 존재
    await waitFor(() => {
      expect(screen.getByText('신규 사용자 추가')).toBeInTheDocument();
    });
  });

  it('신규 사용자 추가 폼 열기', async () => {
    const user = userEvent.setup();

    // Given: 컴포넌트 렌더링
    render(<UserManagement currentUser={mockCurrentUser} />);

    // When: 추가 버튼 클릭
    await waitFor(() => {
      expect(screen.getByText('신규 사용자 추가')).toBeInTheDocument();
    });

    const addButton = screen.getByText('신규 사용자 추가');
    await user.click(addButton);

    // Then: 폼 표시
    expect(screen.getByLabelText(/이름/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/비밀번호/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/역할/i)).toBeInTheDocument();
  });

  it('신규 사용자 생성', async () => {
    const user = userEvent.setup();
    const mockCreateUser = vi.mocked(userManagementLib.createUser);
    mockCreateUser.mockResolvedValue({
      id: 'user-4',
      name: '최신입',
      role: 'staff',
      created_at: '2024-01-02'
    } as any);

    // Given: 폼 열기
    render(<UserManagement currentUser={mockCurrentUser} />);

    await waitFor(() => {
      expect(screen.getByText('신규 사용자 추가')).toBeInTheDocument();
    });

    const addButton = screen.getByText('신규 사용자 추가');
    await user.click(addButton);

    // When: 폼 입력 및 제출
    const nameInput = screen.getByLabelText(/이름/i);
    const passwordInput = screen.getByLabelText(/비밀번호/i);
    const roleSelect = screen.getByLabelText(/역할/i);

    await user.type(nameInput, '최신입');
    await user.type(passwordInput, '123456');
    await user.selectOptions(roleSelect, 'staff');

    const submitButton = screen.getByText('생성');
    await user.click(submitButton);

    // Then: createUser 호출
    await waitFor(() => {
      expect(mockCreateUser).toHaveBeenCalledWith({
        name: '최신입',
        password: '123456',
        role: 'staff'
      });
    });
  });

  it('사용자 삭제', async () => {
    const user = userEvent.setup();
    const mockDeleteUser = vi.mocked(userManagementLib.deleteUser);
    mockDeleteUser.mockResolvedValue();

    // Mock window.confirm
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    // Given: 컴포넌트 렌더링
    render(<UserManagement currentUser={mockCurrentUser} />);

    // When: 삭제 버튼 클릭
    await waitFor(() => {
      expect(screen.getByText('이담당')).toBeInTheDocument();
    });

    const deleteButtons = screen.getAllByText('삭제').filter(button => !button.hasAttribute('disabled'));
    await user.click(deleteButtons[0]);

    // Then: deleteUser 호출
    await waitFor(() => {
      expect(mockDeleteUser).toHaveBeenCalledWith('user-2', 'user-1');
    });
  });

  it('현재 사용자는 삭제 버튼 비활성화', async () => {
    // When: 컴포넌트 렌더링
    render(<UserManagement currentUser={mockCurrentUser} />);

    // Then: 첫 번째 사용자(김관리)의 삭제 버튼은 비활성화
    await waitFor(() => {
      expect(screen.getByText('김관리')).toBeInTheDocument();
    });

    const deleteButtons = screen.getAllByText('삭제');
    expect(deleteButtons[0]).toBeDisabled();
  });

  it('staff 사용자는 접근 불가 메시지 표시', async () => {
    const staffUser = {
      id: 'user-2',
      name: '이담당',
      password: '123456',
      role: 'staff' as const,
      createdAt: '2024-01-01'
    };

    // When: staff 사용자로 렌더링
    render(<UserManagement currentUser={staffUser} />);

    // Then: 접근 불가 메시지 표시
    expect(screen.getByText(/관리자만 접근 가능합니다/i)).toBeInTheDocument();
  });
});
