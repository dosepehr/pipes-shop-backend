import { ApiProperty } from '@nestjs/swagger';
import {
  BaseEntity,
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Product } from './product.entity';
import { File } from 'src/modules/file/entities/file.entity';

@Entity('product_images')
export class ProductImage extends BaseEntity {
  @ApiProperty({ example: 1 })
  @PrimaryGeneratedColumn()
  id: number;

  @ApiProperty({ example: 1 })
  @Column({ type: 'int' })
  productId: number;

  @ManyToOne(() => Product, (product) => product.images, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  product?: Product;

  @ApiProperty({ example: 1 })
  @Column({ type: 'int' })
  fileId: number;

  @ApiProperty({ type: () => File })
  @ManyToOne(() => File, { nullable: false, onDelete: 'CASCADE' })
  file?: File;

  @ApiProperty({ example: 0 })
  @Column({ type: 'int', default: 0 })
  order: number;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  @CreateDateColumn()
  createdAt: Date;
}
