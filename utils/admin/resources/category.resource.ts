import type { ActionContext, ResourceWithOptions } from 'adminjs' with { 'resolution-mode': 'import' };
import { Category } from 'src/modules/categories/entities/category.entity';
import { UserRole } from 'src/modules/users/enums/user-role.enum';

const isAdmin = ({ currentAdmin }: ActionContext): boolean =>
  currentAdmin?.role === UserRole.ADMIN;

export const CategoryResource: ResourceWithOptions = {
  resource: Category,
  options: {
    navigation: { name: 'Catalog', icon: 'Grid' },
    listProperties: ['id', 'name', 'slug', 'parentId', 'createdAt'],
    showProperties: [
      'id',
      'name',
      'slug',
      'description',
      'imageId',
      'parentId',
      'createdAt',
      'updatedAt',
    ],
    editProperties: ['name', 'slug', 'description', 'imageId', 'parentId'],
    filterProperties: ['name', 'slug', 'parentId', 'createdAt'],
    properties: {
      createdBy: { isVisible: false },
      updatedBy: { isVisible: false },
      deletedBy: { isVisible: false },
      recoveredBy: { isVisible: false },
      recoveredAt: { isVisible: false },
      deletedAt: { isVisible: false },
      parent: { isVisible: false },
      children: { isVisible: false },
      products: { isVisible: false },
      image: { isVisible: false },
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
