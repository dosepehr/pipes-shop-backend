import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional } from 'class-validator';
import { ListQueryDto } from 'utils/common/pagination/list-query.dto';

export class FindCategoriesDto extends ListQueryDto {
  @ApiPropertyOptional({
    description:
      'Return only the direct children of this category id. Omit for all levels. ' +
      'For root-only or has-a-parent filtering, use ?parentId=false / ?parentId=true instead.',
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  parentOf?: number;
}
