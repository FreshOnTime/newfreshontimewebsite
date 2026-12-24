import type { NextRequest } from 'next/server';
import { handleLogin } from '@/lib/services/authLoginRoute';
import { authService } from '@/lib/services/authService';

jest.mock('@/lib/services/authService', () => ({ authService: { login: jest.fn() } }));
jest.mock('@/lib/supabaseAuth', () => ({ supabaseAuthEnabled: () => false }));
jest.mock('@/lib/prisma', () => ({ __esModule: true, default: {} }));
const login = authService.login as jest.Mock;
const request = () => ({ json: async () => ({ identifier: 'owner@example.com', password: 'Password123!' }) }) as unknown as NextRequest;

it('explains a refused sign-in', async () => {
  login.mockRejectedValue(new Error('Invalid credentials'));
  const response = await handleLogin(request());
  expect(response.status).toBe(401);
  expect(await response.json()).toEqual({ error: 'Invalid credentials' });
});
it('does not blame the visitor or reveal details when the database fails', async () => {
  const log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  login.mockRejectedValue(new Error('Invalid `prisma.refreshToken.create()` invocation: secret details'));
  const response = await handleLogin(request());
  expect(response.status).toBe(503);
  expect(JSON.stringify(await response.json())).not.toMatch(/prisma|secret/i);
  expect(log).toHaveBeenCalled();
  log.mockRestore();
});
