import type { ActionContext, ResourceWithOptions } from 'adminjs' with { 'resolution-mode': 'import' };
import { ProductSpec } from 'src/modules/specs/entities/product-spec.entity';
import { UserRole } from 'src/modules/users/enums/user-role.enum';

const isAdmin = ({ currentAdmin }: ActionContext): boolean =>
  currentAdmin?.role === UserRole.ADMIN;

export const ProductSpecResource: ResourceWithOptions = {
  resource: ProductSpec,
  options: {
    navigation: { name: 'Catalog', icon: 'List' },
    listProperties: ['id', 'size', 'price', 'stock', 'raceId', 'createdAt'],
    showProperties: [
      'id',
      'size',
      'price',
      'stock',
      'raceId',
      'createdAt',
      'updatedAt',
    ],
    editProperties: ['size', 'price', 'stock', 'raceId'],
    filterProperties: ['size', 'price', 'stock', 'raceId', 'createdAt'],
    properties: {
      createdBy: { isVisible: false },
      updatedBy: { isVisible: false },
      deletedBy: { isVisible: false },
      recoveredBy: { isVisible: false },
      recoveredAt: { isVisible: false },
      deletedAt: { isVisible: false },
      race: { isVisible: false },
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
