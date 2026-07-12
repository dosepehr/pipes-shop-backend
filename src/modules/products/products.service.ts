import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { getRepositoryToken, InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GlobalRepository } from 'utils/global/global.repository';
import { QueryService } from 'utils/common/query/query.service';
import { BaseService } from 'utils/common/services/base.service';
import { ListConfig } from 'utils/interfaces/list-config.interface';
import { Product } from './entities/product.entity';
import { ProductImage } from './entities/product-image.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { slugify } from 'utils/funcs/slug/slugify';
import { FileService } from 'src/modules/file/file.service';
import { CategoriesService } from 'src/modules/categories/categories.service';

const IMAGE_UPLOAD_OPTIONS = {
  allowedMimes: ['image/jpeg', 'image/png', 'image/webp'],
  maxSize: 5 * 1024 * 1024,
  destination: 'products',
  convert: { format: 'webp' as const },
};

@Injectable()
export class ProductsService extends BaseService<Product> {
  listConfig: ListConfig<Product> = {
    filterableFields: [
      { field: 'name', type: 'string' },
      { field: 'slug', type: 'string' },
      { field: 'categoryId', type: 'number' },
      { field: 'createdAt', type: 'date' },
    ],
    orderableFields: ['id', 'name', 'createdAt', 'updatedAt'],
    searchableFields: ['name', 'slug', 'description'],
    defaultRelations: { category: true },
  };

  constructor(
    @Inject(getRepositoryToken(Product))
    repository: GlobalRepository<Product>,
    queryService: QueryService,
    @InjectRepository(ProductImage)
    private readonly productImageRepository: Repository<ProductImage>,
    private readonly fileService: FileService,
    private readonly categoriesService: CategoriesService,
  ) {
    super(repository, queryService);
  }

  async findOneBySlug(slug: string): Promise<Product> {
    const product = await this.repository.findOne({
      where: { slug },
      relations: { category: true, brands: true, images: { file: true } },
    });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async existsById(id: number): Promise<boolean> {
    const product = await this.repository.findOne({
      where: { id },
      withAudit: false,
    });
    return !!product;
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

  async create(
    dto: CreateProductDto,
    images?: Express.Multer.File[],
  ): Promise<Product> {
    const slug = slugify(dto.slug ?? dto.name);
    await this.ensureUniqueSlug(slug);
    await this.assertCategoryExists(dto.categoryId);

    const product = this.repository.create({ ...dto, slug });
    await this.repository.save(product);

    if (images?.length) {
      await this.attachImages(product.id, images);
    }

    return this.findOneBySlug(slug);
  }

  async update(
    id: number,
    dto: UpdateProductDto,
    images?: Express.Multer.File[],
  ): Promise<Product> {
    const product = await this.repository.findOne({
      where: { id },
      withAudit: false,
    });
    if (!product) throw new NotFoundException('Product not found');

    if (dto.slug || dto.name) {
      const slug = slugify(dto.slug ?? dto.name ?? product.slug);
      await this.ensureUniqueSlug(slug, id);
      product.slug = slug;
    }
    if (dto.categoryId !== undefined) {
      await this.assertCategoryExists(dto.categoryId);
      product.categoryId = dto.categoryId;
    }
    if (dto.name !== undefined) product.name = dto.name;
    if (dto.description !== undefined) product.description = dto.description;

    await this.repository.save(product);

    if (images?.length) {
      await this.attachImages(product.id, images);
    }

    return this.repository.findOne({
      where: { id },
      relations: { images: { file: true } },
      withAudit: false,
    }) as Promise<Product>;
  }

  private async attachImages(
    productId: number,
    images: Express.Multer.File[],
  ): Promise<void> {
    const uploaded = await this.fileService.uploadMany(images, IMAGE_UPLOAD_OPTIONS);
    const lastOrder = await this.productImageRepository.count({
      where: { productId },
    });

    const rows = uploaded.map((file, index) =>
      this.productImageRepository.create({
        productId,
        fileId: file.id,
        order: lastOrder + index,
      }),
    );
    await this.productImageRepository.save(rows);
  }

  private async assertCategoryExists(categoryId: number): Promise<void> {
    const exists = await this.categoriesService.existsById(categoryId);
    if (!exists) throw new NotFoundException('Category not found');
  }
}
