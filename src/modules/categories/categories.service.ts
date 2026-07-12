import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { GlobalRepository } from 'utils/global/global.repository';
import { QueryService } from 'utils/common/query/query.service';
import { BaseService } from 'utils/common/services/base.service';
import { ListConfig } from 'utils/interfaces/list-config.interface';
import { ListQueryDto } from 'utils/common/pagination/list-query.dto';
import { SuccessResponse } from 'utils/interfaces/api-responses.interface';
import { PaginatedData } from 'utils/interfaces/pagination-meta.interface';
import { Category } from './entities/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { slugify } from 'utils/funcs/slug/slugify';
import { FileService } from 'src/modules/file/file.service';

@Injectable()
export class CategoriesService extends BaseService<Category> {
  listConfig: ListConfig<Category> = {
    filterableFields: [
      { field: 'name', type: 'string' },
      { field: 'slug', type: 'string' },
      { field: 'parentId', type: 'number', nullable: true },
      { field: 'createdAt', type: 'date' },
    ],
    orderableFields: ['id', 'name', 'createdAt', 'updatedAt'],
    searchableFields: ['name', 'slug', 'description'],
    defaultRelations: { parent: true },
  };

  constructor(
    @Inject(getRepositoryToken(Category))
    repository: GlobalRepository<Category>,
    queryService: QueryService,
    private readonly fileService: FileService,
  ) {
    super(repository, queryService);
  }

  findAllWithParentOf(
    query: ListQueryDto & Record<string, unknown>,
    parentOf?: number,
  ): Promise<SuccessResponse<PaginatedData<Category>>> {
    return this.findAll(
      query,
      this.listConfig,
      {},
      parentOf !== undefined ? { parentId: parentOf } : undefined,
    );
  }

  async findOneBySlug(slug: string): Promise<Category> {
    const category = await this.repository.findOne({
      where: { slug },
      relations: { children: true, products: true, image: true },
    });
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  async existsById(id: number): Promise<boolean> {
    const category = await this.repository.findOne({
      where: { id },
      withAudit: false,
    });
    return !!category;
  }

  private async ensureUniqueSlug(slug: string, excludeId?: number): Promise<void> {
    const existing = await this.repository.findOne({
      where: { slug },
      withAudit: false,
    });
    if (existing && existing.id !== excludeId) {
      throw new ConflictException('Slug already in use');
    }
  }

  private async ensureParentExists(parentId?: number): Promise<void> {
    if (parentId === undefined || parentId === null) return;
    const parent = await this.repository.findOne({
      where: { id: parentId },
      withAudit: false,
    });
    if (!parent) throw new NotFoundException('Parent category not found');
  }

  private static readonly IMAGE_UPLOAD_OPTIONS = {
    allowedMimes: ['image/jpeg', 'image/png', 'image/webp'],
    maxSize: 5 * 1024 * 1024,
    destination: 'categories',
    convert: { format: 'webp' as const },
  };

  async create(
    dto: CreateCategoryDto,
    image?: Express.Multer.File,
  ): Promise<Category> {
    const slug = slugify(dto.slug ?? dto.name);
    await this.ensureUniqueSlug(slug);
    await this.ensureParentExists(dto.parentId);

    const imageId = image
      ? (await this.fileService.upload(image, CategoriesService.IMAGE_UPLOAD_OPTIONS)).id
      : null;

    const category = this.repository.create({
      ...dto,
      slug,
      imageId,
      parentId: dto.parentId ?? null,
    });
    return this.repository.save(category);
  }

  async update(
    id: number,
    dto: UpdateCategoryDto,
    image?: Express.Multer.File,
  ): Promise<Category> {
    const category = await this.repository.findOne({
      where: { id },
      withAudit: false,
    });
    if (!category) throw new NotFoundException('Category not found');

    if (dto.slug || dto.name) {
      const slug = slugify(dto.slug ?? dto.name ?? category.slug);
      await this.ensureUniqueSlug(slug, id);
      category.slug = slug;
    }
    if (dto.parentId !== undefined) {
      await this.ensureParentExists(dto.parentId);
      category.parentId = dto.parentId;
    }
    if (dto.name !== undefined) category.name = dto.name;
    if (dto.description !== undefined) category.description = dto.description;

    if (image) {
      const previousImageId = category.imageId;
      const saved = await this.fileService.upload(image, CategoriesService.IMAGE_UPLOAD_OPTIONS);
      category.imageId = saved.id;
      await this.repository.save(category);
      if (previousImageId) await this.fileService.delete(previousImageId);
      return category;
    }

    return this.repository.save(category);
  }
}
