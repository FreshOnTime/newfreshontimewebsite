import { Component, type ReactNode } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';

const apiFetch = jest.fn();
const refreshSession = jest.fn();
let pathname = '/dashboard';

jest.mock('next/navigation', () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), refresh: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

jest.mock('@/lib/api/client', () => ({
  apiFetch: (...args: unknown[]) => apiFetch(...args),
}));

jest.mock('@/lib/api/authenticated-fetch', () => ({
  refreshSession: (...args: unknown[]) => refreshSession(...args),
}));

jest.mock('@/lib/utils/idleCallback', () => ({
  scheduleIdleTask: (task: () => void) => {
    task();
    return { cancel: jest.fn() };
  },
}));

const account = {
  userId: 'user-1',
  _id: 'user-1',
  firstName: 'Asha',
  phoneNumber: '+12025550199',
  role: 'customer',
  managedAuth: true,
  sessionExpiresAt: Math.floor(Date.now() / 1000) + 3600,
};

function jsonResponse(body: unknown, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

function Probe() {
  const auth = useAuth();
  return (
    <div>
      <p>{auth.loading ? 'loading' : auth.user ? auth.user.firstName : 'signed-out'}</p>
      {auth.error && <p role="alert">{auth.error}</p>}
      <button type="button" onClick={() => void auth.login('asha@example.invalid', 'secret', true).catch(() => undefined)}>
        Sign in
      </button>
      <button type="button" onClick={() => void auth.logout()}>Sign out</button>
      <button type="button" onClick={auth.clearError}>Clear</button>
    </div>
  );
}

class ErrorBoundary extends Component<{ children: ReactNode }, { message: string }> {
  state = { message: '' };

  static getDerivedStateFromError(error: Error) {
    return { message: error.message };
  }

  render() {
    return this.state.message ? <p role="alert">{this.state.message}</p> : this.props.children;
  }
}

function Outside() {
  useAuth();
  return null;
}

describe('AuthProvider session policy', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    pathname = '/dashboard';
    apiFetch.mockImplementation(async (url: string) => {
      if (url === '/api/auth/me') return jsonResponse({ user: account });
      return jsonResponse({});
    });
    refreshSession.mockResolvedValue(jsonResponse({}));
  });

  it('loads the current account on a protected route', async () => {
    render(<AuthProvider><Probe /></AuthProvider>);
    expect(await screen.findByText('Asha')).toBeInTheDocument();
    expect(apiFetch).toHaveBeenCalledWith('/api/auth/me');
  });

  it('refreshes once when the session can be renewed', async () => {
    apiFetch.mockImplementation(async (url: string) => {
      if (url === '/api/auth/me' && apiFetch.mock.calls.filter((call) => call[0] === '/api/auth/me').length === 1) {
        return { ok: false, status: 401, json: async () => ({ canRefresh: true }) };
      }
      if (url === '/api/auth/me') return jsonResponse({ user: account });
      return jsonResponse({});
    });
    render(<AuthProvider><Probe /></AuthProvider>);
    expect(await screen.findByText('Asha')).toBeInTheDocument();
    expect(refreshSession).toHaveBeenCalledTimes(1);
  });

  it('stays signed out when refresh is not available', async () => {
    apiFetch.mockResolvedValue({ ok: false, status: 401, json: async () => ({ canRefresh: false }) });
    render(<AuthProvider><Probe /></AuthProvider>);
    expect(await screen.findByText('signed-out')).toBeInTheDocument();
    expect(refreshSession).not.toHaveBeenCalled();
  });

  it('stores the signed-in account and surfaces a rejected password', async () => {
    const user = userEvent.setup();
    apiFetch.mockImplementation(async (url: string) => {
      if (url === '/api/auth/me') return { ok: false, status: 401, json: async () => ({}) };
      return jsonResponse({ error: 'Invalid credentials' }, 401);
    });
    render(<AuthProvider><Probe /></AuthProvider>);
    await screen.findByText('signed-out');
    apiFetch.mockResolvedValue(jsonResponse({ user: account }));
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Asha')).toBeInTheDocument();
    expect(apiFetch).toHaveBeenCalledWith('/api/auth/signin', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ identifier: 'asha@example.invalid', password: 'secret', rememberMe: true }),
    }));

    apiFetch.mockResolvedValue(jsonResponse({ error: 'Invalid credentials' }, 401));
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials');
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });

  it('clears the account after logout without touching Firebase for managed auth', async () => {
    const user = userEvent.setup();
    render(<AuthProvider><Probe /></AuthProvider>);
    await screen.findByText('Asha');
    apiFetch.mockResolvedValue(jsonResponse({}));
    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByText('signed-out')).toBeInTheDocument();
    expect(apiFetch).toHaveBeenCalledWith('/api/auth/logout', { method: 'POST' });
  });

  it('requires an AuthProvider', async () => {
    render(<ErrorBoundary><Outside /></ErrorBoundary>);
    expect(await screen.findByRole('alert')).toHaveTextContent('useAuth must be used within an AuthProvider');
  });
});
