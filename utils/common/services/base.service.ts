import { FindManyOptions, FindOptionsWhere } from 'typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { auditContext } from '../audit/audit.context';
import { GlobalEntity } from 'utils/global/global.entity';
import { GlobalRepository } from 'utils/global/global.repository';
import { User } from 'src/modules/users/entities/user.entity';
import { QueryService } from '../query/query.service';
import { ListConfig } from 'utils/interfaces/list-config.interface';
import { ListQueryDto } from '../pagination/list-query.dto';
import { SuccessResponse } from 'utils/interfaces/api-responses.interface';
import { PaginatedData } from 'utils/interfaces/pagination-meta.interface';

type UserRef = Pick<User, 'id'>;

export abstract class BaseService<T extends GlobalEntity> {
  constructor(
    protected readonly repository: GlobalRepository<T>,
    protected readonly queryService: QueryService,
  ) {}

  findAll(
    query: ListQueryDto & Record<string, unknown>,
    config: ListConfig<T>,
    overrides: Omit<
      FindManyOptions<T>,
      'where' | 'order' | 'skip' | 'take'
    > = {},
    extraWhere?: FindOptionsWhere<T>,
  ): Promise<SuccessResponse<PaginatedData<T>>> {
    return this.queryService.list(
      this.repository,
      query,
      config,
      overrides,
      extraWhere,
    );
  }

  async softRemove(id: number | FindOptionsWhere<T>): Promise<T> {
    const where =
      typeof id === 'number' ? ({ id } as unknown as FindOptionsWhere<T>) : id;

    const entity = await this.repository.findOne({ where, withAudit: false });
    if (!entity) throw new NotFoundException('Entity not found');

    const ctx = auditContext.getStore();
    if (ctx?.userId) {
      entity.deletedBy = { id: ctx.userId } as UserRef as User;
    }

    await this.repository.softRemove(entity);

    return this.repository.findOne({
      where,
      withDeleted: true,
      withAudit: false,
    }) as Promise<T>;
  }

  async hardRemove(id: number | FindOptionsWhere<T>): Promise<void> {
    const where =
      typeof id === 'number' ? ({ id } as unknown as FindOptionsWhere<T>) : id;

    const entity = await this.repository.findOne({
      where,
      withDeleted: true,
      withAudit: false,
    });
    if (!entity) throw new NotFoundException('Entity not found');

    await this.repository.remove(entity);
  }

  async recover(id: number | FindOptionsWhere<T>): Promise<T> {
    const where =
      typeof id === 'number' ? ({ id } as unknown as FindOptionsWhere<T>) : id;

    const entity = await this.repository.findOne({
      where,
      withDeleted: true,
      withAudit: false,
    });
    if (!entity) throw new NotFoundException('Entity not found');
    if (!entity.deletedAt) throw new BadRequestException('Entity is not deleted');

    await this.repository.safeRecover(entity.id as number);

    return this.repository.findOne({ where, withAudit: false }) as Promise<T>;
  }
}
