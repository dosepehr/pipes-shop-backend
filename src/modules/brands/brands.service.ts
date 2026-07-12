import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { GlobalRepository } from 'utils/global/global.repository';
import { QueryService } from 'utils/common/query/query.service';
import { BaseService } from 'utils/common/services/base.service';
import { ListConfig } from 'utils/interfaces/list-config.interface';
import { ProductBrand } from './entities/product-brand.entity';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';
import { ProductsService } from 'src/modules/products/products.service';

@Injectable()
export class BrandsService extends BaseService<ProductBrand> {
  listConfig: ListConfig<ProductBrand> = {
    filterableFields: [
      { field: 'name', type: 'string' },
      { field: 'productId', type: 'number' },
      { field: 'createdAt', type: 'date' },
    ],
    orderableFields: ['id', 'name', 'createdAt', 'updatedAt'],
    searchableFields: ['name'],
  };

  constructor(
    @Inject(getRepositoryToken(ProductBrand))
    repository: GlobalRepository<ProductBrand>,
    queryService: QueryService,
    private readonly productsService: ProductsService,
  ) {
    super(repository, queryService);
  }

  async findOne(id: number): Promise<ProductBrand> {
    const brand = await this.repository.findOne({
      where: { id },
      relations: { races: true },
    });
    if (!brand) throw new NotFoundException('Brand not found');
    return brand;
  }

  async existsById(id: number): Promise<boolean> {
    const brand = await this.repository.findOne({
      where: { id },
      withAudit: false,
    });
    return !!brand;
  }

  async create(productId: number, dto: CreateBrandDto): Promise<ProductBrand> {
    const productExists = await this.productsService.existsById(productId);
    if (!productExists) throw new NotFoundException('Product not found');

    const brand = this.repository.create({ ...dto, productId });
    return this.repository.save(brand);
  }

  async update(id: number, dto: UpdateBrandDto): Promise<ProductBrand> {
    const brand = await this.repository.findOne({
      where: { id },
      withAudit: false,
    });
    if (!brand) throw new NotFoundException('Brand not found');

    if (dto.name !== undefined) brand.name = dto.name;

    return this.repository.save(brand);
  }
}
