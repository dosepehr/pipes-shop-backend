import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateProductDto {
  @ApiProperty({ example: '1/2" PVC Pipe' })
  @IsString()
  @MaxLength(150)
  name: string;

  @ApiPropertyOptional({ example: '1-2-pvc-pipe' })
  @IsOptional()
  @IsString()
  @MaxLength(170)
  slug?: string;

  @ApiPropertyOptional({ example: 'Durable half-inch PVC pipe' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  categoryId: number;
}
