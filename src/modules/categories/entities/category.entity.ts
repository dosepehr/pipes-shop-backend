import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, Entity, ManyToOne, OneToMany } from 'typeorm';
import { GlobalEntity } from 'utils/global/global.entity';
import { Product } from 'src/modules/products/entities/product.entity';
import { File } from 'src/modules/file/entities/file.entity';

@Entity('categories')
export class Category extends GlobalEntity {
  @ApiProperty({ example: 'Copper Pipes' })
  @Column({ length: 100 })
  name: string;

  @ApiProperty({ example: 'copper-pipes' })
  @Column({ length: 120, unique: true })
  slug: string;

  @ApiPropertyOptional({ example: 'All copper piping products', nullable: true })
  @Column({ type: 'text', nullable: true, default: null })
  description: string | null;

  @ApiPropertyOptional({ example: null, nullable: true })
  @Column({ type: 'int', nullable: true, default: null })
  imageId: number | null;

  @ApiPropertyOptional({ type: () => File, nullable: true })
  @ManyToOne(() => File, { nullable: true, eager: false, onDelete: 'SET NULL' })
  image?: File | null;

  @ApiPropertyOptional({ example: null, nullable: true })
  @Column({ type: 'int', nullable: true, default: null })
  parentId: number | null;

  @ApiPropertyOptional({ type: () => Category, nullable: true })
  @ManyToOne(() => Category, (category) => category.children, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  parent?: Category | null;

  @ApiPropertyOptional({ type: () => [Category] })
  @OneToMany(() => Category, (category) => category.parent)
  children?: Category[];

  @ApiPropertyOptional({ type: () => [Product] })
  @OneToMany(() => Product, (product) => product.category)
  products?: Product[];
}
