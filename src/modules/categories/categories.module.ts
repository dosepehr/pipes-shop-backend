import { Module } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { GlobalRepository } from 'utils/global/global.repository';
import { Category } from './entities/category.entity';
import { CategoriesService } from './categories.service';
import { CategoriesController } from './categories.controller';
import { FileModule } from 'src/modules/file/file.module';

@Module({
  imports: [TypeOrmModule.forFeature([Category]), FileModule],
  controllers: [CategoriesController],
  providers: [
    CategoriesService,
    {
      provide: getRepositoryToken(Category),
      useFactory: (dataSource: DataSource) =>
        new GlobalRepository(Category, dataSource),
      inject: [DataSource],
    },
  ],
  exports: [CategoriesService],
})
export class CategoriesModule {}
