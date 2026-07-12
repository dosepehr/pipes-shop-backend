import type { ActionContext, ResourceWithOptions } from 'adminjs' with { 'resolution-mode': 'import' };
import { ProductImage } from 'src/modules/products/entities/product-image.entity';
import { UserRole } from 'src/modules/users/enums/user-role.enum';

const isAdmin = ({ currentAdmin }: ActionContext): boolean =>
  currentAdmin?.role === UserRole.ADMIN;

export const ProductImageResource: ResourceWithOptions = {
  resource: ProductImage,
  options: {
    navigation: { name: 'Catalog', icon: 'Image' },
    listProperties: ['id', 'productId', 'fileId', 'order', 'createdAt'],
    showProperties: ['id', 'productId', 'fileId', 'order', 'createdAt'],
    editProperties: ['order'],
    filterProperties: ['productId', 'fileId', 'createdAt'],
    properties: {
      product: { isVisible: false },
      file: { isVisible: false },
    },
    actions: {
      list: { isAccessible: isAdmin },
      show: { isAccessible: isAdmin },
      new: { isVisible: false },
      edit: { isAccessible: isAdmin },
      delete: { isVisible: false },
      bulkDelete: { isVisible: false },
    },
  },
};
