import {businessPhoneSchema,normalizeSriLankanPhone} from '@/lib/utils/validation';
import {offeringsFromSpecialties,canonicalSpecialties} from '@/lib/businessOnboarding';
it.each(['0771234567','077 123 4567','+94 77 123 4567','94771234567'])('normalizes %s',phone=>expect(businessPhoneSchema.parse(phone)).toBe('+94771234567'));
it.each(['1234567890','0000000000','----------','07712','+1 202 555 0100','0771234567 ext 4'])('rejects %s',phone=>expect(normalizeSriLankanPhone(phone)).toBeNull());
it('preserves preselected specialty categories',()=>expect(canonicalSpecialties(offeringsFromSpecialties(['food-hampers','tea-coffee']))).toEqual(['food-hampers','tea-coffee']));
