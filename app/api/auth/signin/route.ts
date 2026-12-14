import { handleLogin } from '@/lib/services/authLoginRoute';
import { withRateLimit } from '@/lib/utils/rateLimit';

export const POST = withRateLimit(handleLogin, 'auth');
