import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, Entity, ManyToOne, OneToMany } from 'typeorm';
import { GlobalEntity } from 'utils/global/global.entity';
import { ProductBrand } from 'src/modules/brands/entities/product-brand.entity';
import { ProductSpec } from 'src/modules/specs/entities/product-spec.entity';

@Entity('product_brand_races')
export class ProductBrandRace extends GlobalEntity {
  @ApiProperty({ example: 'Rautitan Stabil' })
  @Column({ length: 100 })
  name: string;

  @ApiProperty({ example: 1 })
  @Column({ type: 'int' })
  brandId: number;

  @ApiPropertyOptional({ type: () => ProductBrand })
  @ManyToOne(() => ProductBrand, (brand) => brand.races, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  brand?: ProductBrand;

  @ApiPropertyOptional({ type: () => [ProductSpec] })
  @OneToMany(() => ProductSpec, (spec) => spec.race)
  specs?: ProductSpec[];
}
