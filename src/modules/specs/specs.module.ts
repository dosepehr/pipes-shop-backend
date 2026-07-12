import { Module } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { GlobalRepository } from 'utils/global/global.repository';
import { ProductSpec } from './entities/product-spec.entity';
import { SpecsService } from './specs.service';
import { SpecsController } from './specs.controller';
import { RacesModule } from 'src/modules/races/races.module';

@Module({
  imports: [TypeOrmModule.forFeature([ProductSpec]), RacesModule],
  controllers: [SpecsController],
  providers: [
    SpecsService,
    {
      provide: getRepositoryToken(ProductSpec),
      useFactory: (dataSource: DataSource) =>
        new GlobalRepository(ProductSpec, dataSource),
      inject: [DataSource],
    },
  ],
  exports: [SpecsService],
})
export class SpecsModule {}
