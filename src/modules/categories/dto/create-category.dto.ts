import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Copper Pipes' })
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ example: 'copper-pipes' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  slug?: string;

  @ApiPropertyOptional({ example: 'All copper piping products' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: null, nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  parentId?: number;
}
