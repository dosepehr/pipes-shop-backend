import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional } from 'class-validator';
import { ListQueryDto } from 'utils/common/pagination/list-query.dto';

export class FindProductsDto extends ListQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by category id',
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  categoryId?: number;
}
