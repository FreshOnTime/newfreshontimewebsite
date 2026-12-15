import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginForm } from '@/components/auth/LoginForm';
import { useAuth } from '@/contexts/AuthContext';

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => {
    const React = jest.requireActual<typeof import('react')>('react');
    return React.createElement('a', { href, ...rest }, children);
  },
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: jest.fn(),
}));

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const login = jest.fn();
const clearError = jest.fn();

const authValue = {
  user: null,
  loading: false,
  error: null as string | null,
  clearError,
  login,
  loginWithGoogle: jest.fn(),
  signup: jest.fn(),
  logout: jest.fn(),
  refreshAuth: jest.fn(),
};

describe('LoginForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    authValue.error = null;
    mockUseAuth.mockReturnValue(authValue);
    login.mockResolvedValue({
      _id: 'user-1',
      userId: 'user-1',
      firstName: 'Grower',
      phoneNumber: '0770000000',
      role: 'customer',
    });
  });

  it('marks both credentials as required and keeps submit disabled until they are filled', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    const identifier = screen.getByLabelText('Email or phone');
    const password = screen.getByLabelText('Password');
    const submit = screen.getByRole('button', { name: /continue/i });

    expect(identifier).toBeRequired();
    expect(password).toBeRequired();
    expect(submit).toBeDisabled();

    await user.type(identifier, 'grower@example.com');
    expect(submit).toBeDisabled();

    await user.type(password, 'secret123');
    expect(submit).toBeEnabled();
  });

  it('trims the identifier and passes the remember-me preference to login', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(screen.getByLabelText('Email or phone'), '  grower@example.com  ');
    await user.type(screen.getByLabelText('Password'), 'secret123');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /continue/i }));

    await waitFor(() => {
      expect(login).toHaveBeenCalledWith('grower@example.com', 'secret123', true);
    });
  });

  it('renders the authentication error in an alert and clears stale errors on mount', () => {
    authValue.error = 'Email or password is incorrect.';
    render(<LoginForm />);

    expect(screen.getByRole('alert')).toHaveTextContent('Email or password is incorrect.');
    expect(clearError).toHaveBeenCalled();
  });
});
