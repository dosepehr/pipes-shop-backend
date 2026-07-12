import type { ActionContext, ResourceWithOptions } from 'adminjs' with { 'resolution-mode': 'import' };
import { ProductBrandRace } from 'src/modules/races/entities/product-brand-race.entity';
import { UserRole } from 'src/modules/users/enums/user-role.enum';

const isAdmin = ({ currentAdmin }: ActionContext): boolean =>
  currentAdmin?.role === UserRole.ADMIN;

export const ProductBrandRaceResource: ResourceWithOptions = {
  resource: ProductBrandRace,
  options: {
    navigation: { name: 'Catalog', icon: 'GitBranch' },
    listProperties: ['id', 'name', 'brandId', 'createdAt'],
    showProperties: ['id', 'name', 'brandId', 'createdAt', 'updatedAt'],
    editProperties: ['name', 'brandId'],
    filterProperties: ['name', 'brandId', 'createdAt'],
    properties: {
      createdBy: { isVisible: false },
      updatedBy: { isVisible: false },
      deletedBy: { isVisible: false },
      recoveredBy: { isVisible: false },
      recoveredAt: { isVisible: false },
      deletedAt: { isVisible: false },
      brand: { isVisible: false },
      specs: { isVisible: false },
    },
    actions: {
      list: { isAccessible: isAdmin },
      show: { isAccessible: isAdmin },
      new: { isAccessible: isAdmin },
      edit: { isAccessible: isAdmin },
      delete: { isVisible: false },
      bulkDelete: { isVisible: false },
    },
  },
};
