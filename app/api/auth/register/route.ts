import { createRegistrationHandler } from '@/lib/services/authRegistrationRoute';
import { withRateLimit } from '@/lib/utils/rateLimit';

// Keep historical register behavior while sharing validation and session creation.
export const POST = withRateLimit(createRegistrationHandler(), 'auth');
