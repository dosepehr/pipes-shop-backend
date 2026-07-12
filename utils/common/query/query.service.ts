import { Injectable } from '@nestjs/common';
import { FindManyOptions, FindOptionsWhere, ObjectLiteral, Repository } from 'typeorm';
import { FilterService } from '../filtering/filter.service';
import { SearchService } from '../searching/search.service';
import { OrderingService } from '../ordering/ordering.service';
import { PaginationService } from '../pagination/pagination.service';
import { ListQueryDto } from '../pagination/list-query.dto';
import { ListConfig } from 'utils/interfaces/list-config.interface';
import { SuccessResponse } from 'utils/interfaces/api-responses.interface';
import { PaginatedData } from 'utils/interfaces/pagination-meta.interface';

@Injectable()
export class QueryService {
  constructor(
    private readonly filterService: FilterService,
    private readonly searchService: SearchService,
    private readonly orderingService: OrderingService,
    private readonly paginationService: PaginationService,
  ) {}

  async list<T extends ObjectLiteral>(
    repository: Repository<T>,
    query: ListQueryDto & Record<string, unknown>,
    config: ListConfig<T>,
    overrides: Omit<FindManyOptions<T>, 'where' | 'order' | 'skip' | 'take'> = {},
    /**
     * Extra exact-match condition ANDed into every where-branch, on top of
     * whatever filter/search produced. For conditions that can't be expressed
     * through the generic filter query string (e.g. a value scoped from the
     * URL path rather than a query param, or a column that's also registered
     * as a nullable-presence filter under the same name).
     */
    extraWhere?: FindOptionsWhere<T>,
  ): Promise<SuccessResponse<PaginatedData<T>>> {
    const { where: filterWhere, withDeleted: filterWithDeleted } =
      this.filterService.buildQuery<T>(query, config.filterableFields);

    const searchWhere = this.searchService.buildSearch<T>(
      query.search,
      config.searchableFields,
      filterWhere,
    );

    const where = this.andWhere(searchWhere, extraWhere);

    const order = this.orderingService.buildOrder<T>(
      query.ordering,
      config.orderableFields,
    );

    const withDeleted = query.withDeleted ?? filterWithDeleted;

    return this.paginationService.paginate(repository, query, {
      relations: config.defaultRelations,
      ...overrides,
      where,
      order,
      withDeleted,
    });
  }

  private andWhere<T extends ObjectLiteral>(
    where: FindOptionsWhere<T> | FindOptionsWhere<T>[] | undefined,
    extraWhere?: FindOptionsWhere<T>,
  ): FindOptionsWhere<T> | FindOptionsWhere<T>[] | undefined {
    if (!extraWhere) return where;
    if (Array.isArray(where)) {
      return where.map((branch) => ({ ...branch, ...extraWhere }));
    }
    return { ...(where ?? {}), ...extraWhere };
  }
}
