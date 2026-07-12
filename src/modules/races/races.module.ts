import { Module } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { GlobalRepository } from 'utils/global/global.repository';
import { ProductBrandRace } from './entities/product-brand-race.entity';
import { RacesService } from './races.service';
import { RacesController } from './races.controller';
import { BrandsModule } from 'src/modules/brands/brands.module';

@Module({
  imports: [TypeOrmModule.forFeature([ProductBrandRace]), BrandsModule],
  controllers: [RacesController],
  providers: [
    RacesService,
    {
      provide: getRepositoryToken(ProductBrandRace),
      useFactory: (dataSource: DataSource) =>
        new GlobalRepository(ProductBrandRace, dataSource),
      inject: [DataSource],
    },
  ],
  exports: [RacesService],
})
export class RacesModule {}
