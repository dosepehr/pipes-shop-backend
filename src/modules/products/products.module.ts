import { Module } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { GlobalRepository } from 'utils/global/global.repository';
import { Product } from './entities/product.entity';
import { ProductImage } from './entities/product-image.entity';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { FileModule } from 'src/modules/file/file.module';
import { CategoriesModule } from 'src/modules/categories/categories.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Product, ProductImage]),
    FileModule,
    CategoriesModule,
  ],
  controllers: [ProductsController],
  providers: [
    ProductsService,
    {
      provide: getRepositoryToken(Product),
      useFactory: (dataSource: DataSource) =>
        new GlobalRepository(Product, dataSource),
      inject: [DataSource],
    },
  ],
  exports: [ProductsService],
})
export class ProductsModule {}
