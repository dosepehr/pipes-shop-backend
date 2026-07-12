import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, Entity, ManyToOne } from 'typeorm';
import { GlobalEntity } from 'utils/global/global.entity';
import { ProductBrandRace } from 'src/modules/races/entities/product-brand-race.entity';

@Entity('product_specs')
export class ProductSpec extends GlobalEntity {
  @ApiProperty({ example: '20mm' })
  @Column({ length: 50 })
  size: string;

  @ApiProperty({ example: 12.5 })
  @Column({ type: 'decimal', precision: 12, scale: 2 })
  price: number;

  @ApiProperty({ example: 100 })
  @Column({ type: 'int', default: 0 })
  stock: number;

  @ApiProperty({ example: 1 })
  @Column({ type: 'int' })
  raceId: number;

  @ApiPropertyOptional({ type: () => ProductBrandRace })
  @ManyToOne(() => ProductBrandRace, (race) => race.specs, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  race?: ProductBrandRace;
}
