import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, Entity, ManyToOne, OneToMany } from 'typeorm';
import { GlobalEntity } from 'utils/global/global.entity';
import { Category } from 'src/modules/categories/entities/category.entity';
import { ProductBrand } from 'src/modules/brands/entities/product-brand.entity';
import { ProductImage } from './product-image.entity';

@Entity('products')
export class Product extends GlobalEntity {
  @ApiProperty({ example: '1/2" PVC Pipe' })
  @Column({ length: 150 })
  name: string;

  @ApiProperty({ example: '1-2-pvc-pipe' })
  @Column({ length: 170, unique: true })
  slug: string;

  @ApiPropertyOptional({ example: 'Durable half-inch PVC pipe', nullable: true })
  @Column({ type: 'text', nullable: true, default: null })
  description: string | null;

  @ApiPropertyOptional({ type: () => [ProductImage] })
  @OneToMany(() => ProductImage, (image) => image.product)
  images?: ProductImage[];

  @ApiProperty({ example: 1 })
  @Column({ type: 'int' })
  categoryId: number;

  @ApiPropertyOptional({ type: () => Category })
  @ManyToOne(() => Category, (category) => category.products, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  category?: Category;

  @ApiPropertyOptional({ type: () => [ProductBrand] })
  @OneToMany(() => ProductBrand, (brand) => brand.product)
  brands?: ProductBrand[];
}
