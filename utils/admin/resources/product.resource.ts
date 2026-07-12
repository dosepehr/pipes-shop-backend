import type { ActionContext, ResourceWithOptions } from 'adminjs' with { 'resolution-mode': 'import' };
import { Product } from 'src/modules/products/entities/product.entity';
import { UserRole } from 'src/modules/users/enums/user-role.enum';

const isAdmin = ({ currentAdmin }: ActionContext): boolean =>
  currentAdmin?.role === UserRole.ADMIN;

export const ProductResource: ResourceWithOptions = {
  resource: Product,
  options: {
    navigation: { name: 'Catalog', icon: 'Package' },
    listProperties: ['id', 'name', 'slug', 'categoryId', 'createdAt'],
    showProperties: [
      'id',
      'name',
      'slug',
      'description',
      'categoryId',
      'createdAt',
      'updatedAt',
    ],
    editProperties: ['name', 'slug', 'description', 'categoryId'],
    filterProperties: ['name', 'slug', 'categoryId', 'createdAt'],
    properties: {
      createdBy: { isVisible: false },
      updatedBy: { isVisible: false },
      deletedBy: { isVisible: false },
      recoveredBy: { isVisible: false },
      recoveredAt: { isVisible: false },
      deletedAt: { isVisible: false },
      category: { isVisible: false },
      brands: { isVisible: false },
      images: { isVisible: false },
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
