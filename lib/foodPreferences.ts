import { townName } from './foodDiscovery';
import { z } from 'zod';
import { makerKinds, publicMakerWhere } from './makers';
import type { Prisma } from '@prisma/client';

export const foodKinds = makerKinds.slice(0, 7);
export const foodPreferenceInput = z.object({
  town: z.string().trim().max(100).refine(town => !/[%_\\]/.test(town), 'Enter a town name'),
  kinds: z.array(z.enum(makerKinds).refine(kind => foodKinds.includes(kind)))
    .max(foodKinds.length).transform(values => Array.from(new Set(values))),
}).strict();
export type FoodChoice = z.infer<typeof foodPreferenceInput>;

export function recommendationWhere({ town, kinds }: FoodChoice): Prisma.MakerItemWhereInput {
  return {
    published: true,
    moderationBlocked: false,
    kind: { in: kinds.length ? kinds : foodKinds },
    supplier: {
      ...publicMakerWhere,
      ...(town ? { makerTown: { contains: townName(town), mode: 'insensitive' as const } } : {}),
    },
  };
}
