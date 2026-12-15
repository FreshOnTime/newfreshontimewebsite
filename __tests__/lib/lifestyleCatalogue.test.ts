import {businessTypes, businessTypeLabels, businessTypeDetails} from '@/lib/businessTypes';
import {makerKinds} from '@/lib/makers';
import {getDepartment} from '@/lib/foodDepartments';
import {productDraftRow} from '@/lib/productIntake';
import {suggestionsFor} from '@/lib/businessOnboarding';
it('preserves legacy business types and supports lifestyle classifications',()=>{for(const type of businessTypes){expect(businessTypeLabels[type]).toBeTruthy();expect(businessTypeDetails[type]).toBeTruthy();expect(Array.isArray(suggestionsFor(type))).toBe(true);}expect(businessTypes).toContain('restaurant');expect(businessTypes).toContain('home_living');expect(getDepartment('home-living')?.type).toBe('home_living');});
it('validates existing and lifestyle product categories through the same listing schema',()=>{for(const kind of ['Bakery','Home & living','Fashion & accessories']){expect(makerKinds).toContain(kind);expect(productDraftRow.safeParse({name:'Sample product',description:'Description',kind,price:100,madeToOrder:false,dietaryTags:[]}).success).toBe(true);}});
