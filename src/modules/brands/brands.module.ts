import { Module } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { GlobalRepository } from 'utils/global/global.repository';
import { ProductBrand } from './entities/product-brand.entity';
import { BrandsService } from './brands.service';
import { BrandsController } from './brands.controller';
import { ProductsModule } from 'src/modules/products/products.module';

@Module({
  imports: [TypeOrmModule.forFeature([ProductBrand]), ProductsModule],
  controllers: [BrandsController],
  providers: [
    BrandsService,
    {
      provide: getRepositoryToken(ProductBrand),
      useFactory: (dataSource: DataSource) =>
        new GlobalRepository(ProductBrand, dataSource),
      inject: [DataSource],
    },
  ],
  exports: [BrandsService],
})
export class BrandsModule {}
