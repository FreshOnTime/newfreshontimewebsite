import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import { BASE_URL } from './fixtures';
import { currentUserId } from './session';

export interface GrowthRequestRow {
  id: string;
  title: string;
  requirement: string;
  kind: string;
  quantity: number;
  budget: number | null;
  neededBy: string;
  status: string;
  quoteAmount: number | null;
  quoteTerms: string | null;
  updatedAt: string;
  supplier?: { name: string; makerHandle: string | null } | null;
  businessLead?: {
    stage: string;
    notes: string;
    followUpAt: string | null;
    updatedAt: string;
  } | null;
}

export interface CustomerGrowthData {
  accountId: string;
  requests: GrowthRequestRow[];
  claims: Array<{
    id: string;
    status: string;
    prospectId: string;
    prospect: { name: string };
  }>;
}

export interface BusinessGrowthData {
  accountId: string;
  supplier: { id: string; name: string };
  requests: GrowthRequestRow[];
  items: Array<{
    id: string;
    name: string;
    wholesale: {
      itemId: string;
      moq: number;
      unit: string;
      unitPrice: number | null;
      leadDays: number;
      terms: string;
      published: boolean;
      blocked: boolean;
    } | null;
  }>;
  tier: string;
  tradeLimit: number;
}

export interface AdminGrowthData {
  claims: Array<{
    id: string;
    status: string;
    updatedAt: string;
    evidence: string;
    prospect: { name: string };
    user: { email: string | null; firstName: string };
  }>;
  plans: Array<{
    id: string;
    name: string;
    growthPlan: { tier: string; expiresAt: string | null } | null;
  }>;
  trade: Array<{
    itemId: string;
    published: boolean;
    blocked: boolean;
    item: { name: string; supplier: { name: string } };
  }>;
  pagination?: {
    claims: { page: number; more: boolean };
    plans: { page: number; more: boolean };
    trade: { page: number; more: boolean };
  };
}

export async function expectApiOk(response: APIResponse, label: string) {
  if (response.ok()) return;
  const body = await response.text();
  throw new Error(`${label} failed (${response.status()}): ${body}`);
}

export function postCustomerAction(api: APIRequestContext, body: Record<string, unknown>) {
  return api.post('/api/growth/customer', {
    headers: { origin: BASE_URL },
    data: body,
  });
}

export function postBusinessAction(api: APIRequestContext, body: Record<string, unknown>) {
  return api.post('/api/growth/business', {
    headers: { origin: BASE_URL },
    data: body,
  });
}

export function postAdminAction(api: APIRequestContext, body: Record<string, unknown>) {
  return api.post('/api/admin/growth', {
    headers: { origin: BASE_URL },
    data: body,
  });
}

export async function expectApiError(
  response: APIResponse,
  status: number,
  error: string,
  message?: string,
): Promise<void> {
  expect(response.status(), message).toBe(status);
  expect(await response.json(), message).toEqual({ error });
}

export async function getCustomerGrowth(api: APIRequestContext): Promise<CustomerGrowthData> {
  const response = await api.get('/api/growth/customer');
  await expectApiOk(response, 'Load customer growth data');
  return (await response.json()) as CustomerGrowthData;
}

export async function getBusinessGrowth(api: APIRequestContext): Promise<BusinessGrowthData> {
  const response = await api.get('/api/growth/business');
  await expectApiOk(response, 'Load business growth data');
  return (await response.json()) as BusinessGrowthData;
}

export async function getAdminGrowth(api: APIRequestContext): Promise<AdminGrowthData> {
  const response = await api.get('/api/admin/growth');
  await expectApiOk(response, 'Load admin growth data');
  return (await response.json()) as AdminGrowthData;
}

export async function findRequestByTitle(
  api: APIRequestContext,
  title: string,
): Promise<GrowthRequestRow> {
  const data = await getCustomerGrowth(api);
  const request = data.requests.find((row) => row.title === title);
  expect(request, `Customer request "${title}" was not returned by the growth API`).toBeTruthy();
  return request!;
}

export async function findRequestById(
  api: APIRequestContext,
  id: string,
): Promise<GrowthRequestRow> {
  const data = await getCustomerGrowth(api);
  const request = data.requests.find((row) => row.id === id);
  expect(request, `Customer request ${id} was not returned by the growth API`).toBeTruthy();
  return request!;
}

export async function findBusinessRequestByTitle(
  api: APIRequestContext,
  title: string,
): Promise<GrowthRequestRow> {
  const data = await getBusinessGrowth(api);
  const request = data.requests.find((row) => row.title === title);
  expect(request, `Business request "${title}" was not returned by the growth API`).toBeTruthy();
  return request!;
}

export async function createFoodRequest(
  api: APIRequestContext,
  options: {
    title: string;
    supplierId: string;
    requirement?: string;
    kind?: 'custom' | 'wholesale';
    quantity?: number;
    budget?: number | null;
    neededBy?: Date;
    itemId?: string;
  },
): Promise<GrowthRequestRow> {
  const accountId = await currentUserId(api);
  const response = await postCustomerAction(api, {
    action: 'request',
    accountId,
    supplierId: options.supplierId,
    ...(options.itemId ? { itemId: options.itemId } : {}),
    title: options.title,
    requirement:
      options.requirement || 'Fictional browser-test requirement; no real customer data.',
    kind: options.kind || 'custom',
    quantity: options.quantity ?? 1,
    budget: options.budget ?? null,
    neededBy: (options.neededBy || futureNeededBy(10)).toISOString(),
  });
  await expectApiOk(response, `Create food request "${options.title}"`);
  return findRequestByTitle(api, options.title);
}

export async function quoteFoodRequest(
  api: APIRequestContext,
  request: Pick<GrowthRequestRow, 'id' | 'updatedAt'>,
  amount: number,
  terms: string,
): Promise<void> {
  const accountId = await currentUserId(api);
  const response = await postBusinessAction(api, {
    action: 'quote',
    accountId,
    requestId: request.id,
    version: request.updatedAt,
    amount,
    terms,
  });
  await expectApiOk(response, `Quote food request ${request.id}`);
}

export async function setLeadStage(
  api: APIRequestContext,
  request: GrowthRequestRow,
  stage: 'new' | 'contacted' | 'won' | 'lost',
  notes: string,
): Promise<void> {
  const accountId = await currentUserId(api);
  const response = await postBusinessAction(api, {
    action: 'lead',
    accountId,
    requestId: request.id,
    version: request.businessLead?.updatedAt || request.updatedAt,
    stage,
    notes,
    followUpAt: null,
  });
  await expectApiOk(response, `Set lead stage for ${request.id}`);
}

export function uniqueTitle(prefix: string) {
  return `${prefix} ${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function futureDateInput(days = 10) {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

export function futureNeededBy(days = 10) {
  return new Date(`${futureDateInput(days)}T12:00:00.000Z`);
}
