import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { GlobalRepository } from 'utils/global/global.repository';
import { QueryService } from 'utils/common/query/query.service';
import { BaseService } from 'utils/common/services/base.service';
import { ListConfig } from 'utils/interfaces/list-config.interface';
import { ProductBrandRace } from './entities/product-brand-race.entity';
import { CreateRaceDto } from './dto/create-race.dto';
import { UpdateRaceDto } from './dto/update-race.dto';
import { BrandsService } from 'src/modules/brands/brands.service';

@Injectable()
export class RacesService extends BaseService<ProductBrandRace> {
  listConfig: ListConfig<ProductBrandRace> = {
    filterableFields: [
      { field: 'name', type: 'string' },
      { field: 'brandId', type: 'number' },
      { field: 'createdAt', type: 'date' },
    ],
    orderableFields: ['id', 'name', 'createdAt', 'updatedAt'],
    searchableFields: ['name'],
  };

  constructor(
    @Inject(getRepositoryToken(ProductBrandRace))
    repository: GlobalRepository<ProductBrandRace>,
    queryService: QueryService,
    private readonly brandsService: BrandsService,
  ) {
    super(repository, queryService);
  }

  async findOne(id: number): Promise<ProductBrandRace> {
    const race = await this.repository.findOne({
      where: { id },
      relations: { specs: true },
    });
    if (!race) throw new NotFoundException('Race not found');
    return race;
  }

  async existsById(id: number): Promise<boolean> {
    const race = await this.repository.findOne({
      where: { id },
      withAudit: false,
    });
    return !!race;
  }

  async create(brandId: number, dto: CreateRaceDto): Promise<ProductBrandRace> {
    const brandExists = await this.brandsService.existsById(brandId);
    if (!brandExists) throw new NotFoundException('Brand not found');

    const race = this.repository.create({ ...dto, brandId });
    return this.repository.save(race);
  }

  async update(id: number, dto: UpdateRaceDto): Promise<ProductBrandRace> {
    const race = await this.repository.findOne({
      where: { id },
      withAudit: false,
    });
    if (!race) throw new NotFoundException('Race not found');

    if (dto.name !== undefined) race.name = dto.name;

    return this.repository.save(race);
  }
}
