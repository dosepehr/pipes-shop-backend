import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, Entity, ManyToOne, OneToMany } from 'typeorm';
import { GlobalEntity } from 'utils/global/global.entity';
import { Product } from 'src/modules/products/entities/product.entity';
import { ProductBrandRace } from 'src/modules/races/entities/product-brand-race.entity';

@Entity('product_brands')
export class ProductBrand extends GlobalEntity {
  @ApiProperty({ example: 'Rehau' })
  @Column({ length: 100 })
  name: string;

  @ApiProperty({ example: 1 })
  @Column({ type: 'int' })
  productId: number;

  @ApiPropertyOptional({ type: () => Product })
  @ManyToOne(() => Product, (product) => product.brands, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  product?: Product;

  @ApiPropertyOptional({ type: () => [ProductBrandRace] })
  @OneToMany(() => ProductBrandRace, (race) => race.brand)
  races?: ProductBrandRace[];
}
