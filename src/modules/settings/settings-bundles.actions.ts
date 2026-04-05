'use server';

import { getBranchFuneralLinksAction } from '@/modules/funeral-links/funeral-links.actions';
import { getCategoriesDataAction } from '@/modules/categories/categories.actions';
import { getBranchFuneralEventColorsAction } from '@/modules/funerals/funerals.actions';
import type { BranchFuneralLink } from '@/modules/funeral-links/funeral-links.actions';
import type { Category, CategoryGroup } from '@/types';
import type { BranchFuneralEventColors } from '@/modules/funerals/funerals.event-colors';

/** Jeden POST zamiast trzech rĂłwnolegĹ‚ych akcji w â€žUstawieniach oddziaĹ‚uâ€ť. */
export async function getBranchGeneralSettingsBundleAction(branchId: string, companyId: string): Promise<{
  links: BranchFuneralLink[];
  groups: CategoryGroup[];
  categories: Category[];
  eventColors: BranchFuneralEventColors;
}> {
  const [links, catData, eventColors] = await Promise.all([
    getBranchFuneralLinksAction(branchId),
    getCategoriesDataAction(companyId),
    getBranchFuneralEventColorsAction(branchId),
  ]);
  return {
    links,
    groups: catData.groups,
    categories: catData.categories,
    eventColors,
  };
}
