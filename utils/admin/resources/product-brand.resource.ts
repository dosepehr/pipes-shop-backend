import type { ActionContext, ResourceWithOptions } from 'adminjs' with { 'resolution-mode': 'import' };
import { ProductBrand } from 'src/modules/brands/entities/product-brand.entity';
import { UserRole } from 'src/modules/users/enums/user-role.enum';

const isAdmin = ({ currentAdmin }: ActionContext): boolean =>
  currentAdmin?.role === UserRole.ADMIN;

export const ProductBrandResource: ResourceWithOptions = {
  resource: ProductBrand,
  options: {
    navigation: { name: 'Catalog', icon: 'Tag' },
    listProperties: ['id', 'name', 'productId', 'createdAt'],
    showProperties: ['id', 'name', 'productId', 'createdAt', 'updatedAt'],
    editProperties: ['name', 'productId'],
    filterProperties: ['name', 'productId', 'createdAt'],
    properties: {
      createdBy: { isVisible: false },
      updatedBy: { isVisible: false },
      deletedBy: { isVisible: false },
      recoveredBy: { isVisible: false },
      recoveredAt: { isVisible: false },
      deletedAt: { isVisible: false },
      product: { isVisible: false },
      races: { isVisible: false },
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
