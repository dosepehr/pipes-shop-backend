import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { GlobalRepository } from 'utils/global/global.repository';
import { QueryService } from 'utils/common/query/query.service';
import { BaseService } from 'utils/common/services/base.service';
import { ListConfig } from 'utils/interfaces/list-config.interface';
import { ProductSpec } from './entities/product-spec.entity';
import { CreateSpecDto } from './dto/create-spec.dto';
import { UpdateSpecDto } from './dto/update-spec.dto';
import { RacesService } from 'src/modules/races/races.service';

@Injectable()
export class SpecsService extends BaseService<ProductSpec> {
  listConfig: ListConfig<ProductSpec> = {
    filterableFields: [
      { field: 'size', type: 'string' },
      { field: 'price', type: 'number' },
      { field: 'stock', type: 'number' },
      { field: 'raceId', type: 'number' },
      { field: 'createdAt', type: 'date' },
    ],
    orderableFields: ['id', 'size', 'price', 'stock', 'createdAt', 'updatedAt'],
    searchableFields: ['size'],
  };

  constructor(
    @Inject(getRepositoryToken(ProductSpec))
    repository: GlobalRepository<ProductSpec>,
    queryService: QueryService,
    private readonly racesService: RacesService,
  ) {
    super(repository, queryService);
  }

  async findOne(id: number): Promise<ProductSpec> {
    const spec = await this.repository.findOne({ where: { id } });
    if (!spec) throw new NotFoundException('Spec not found');
    return spec;
  }

  async create(raceId: number, dto: CreateSpecDto): Promise<ProductSpec> {
    const raceExists = await this.racesService.existsById(raceId);
    if (!raceExists) throw new NotFoundException('Race not found');

    const spec = this.repository.create({ ...dto, raceId });
    return this.repository.save(spec);
  }

  async update(id: number, dto: UpdateSpecDto): Promise<ProductSpec> {
    const spec = await this.repository.findOne({
      where: { id },
      withAudit: false,
    });
    if (!spec) throw new NotFoundException('Spec not found');

    if (dto.size !== undefined) spec.size = dto.size;
    if (dto.price !== undefined) spec.price = dto.price;
    if (dto.stock !== undefined) spec.stock = dto.stock;

    return this.repository.save(spec);
  }
}
