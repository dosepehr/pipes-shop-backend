import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RacesService } from './races.service';
import { CreateRaceDto } from './dto/create-race.dto';
import { UpdateRaceDto } from './dto/update-race.dto';
import { FindRacesDto } from './dto/find-races.dto';
import { ProductBrandRace } from './entities/product-brand-race.entity';
import { Public } from 'utils/decorators/public.decorator';
import { Roles } from 'utils/decorators/roles.decorator';
import { UserRole } from 'src/modules/users/enums/user-role.enum';
import { DocsResponse } from 'utils/decorators/docs-response.decorator';
import { DocsErrors } from 'utils/decorators/docs-errors.decorator';
import { ApiPaginated } from 'utils/decorators/docs-paginated.decorator';

@ApiTags('Races')
@ApiBearerAuth('access-token')
@Controller()
export class RacesController {
  constructor(private readonly racesService: RacesService) {}

  @Public()
  @Get('brands/:brandId/races')
  @ApiPaginated(ProductBrandRace)
  findAll(
    @Param('brandId', ParseIntPipe) brandId: number,
    @Query() query: FindRacesDto,
  ) {
    return this.racesService.findAll(
      { ...query, brandId },
      this.racesService.listConfig,
    );
  }

  @Public()
  @Get('races/:id')
  @DocsResponse('Race retrieved successfully', ProductBrandRace)
  @DocsErrors(404)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.racesService.findOne(id);
  }

  @Roles(UserRole.ADMIN)
  @Post('brands/:brandId/races')
  @DocsResponse('Race created successfully', ProductBrandRace, { status: 201 })
  @DocsErrors(400, 404)
  create(
    @Param('brandId', ParseIntPipe) brandId: number,
    @Body() dto: CreateRaceDto,
  ) {
    return this.racesService.create(brandId, dto);
  }

  @Roles(UserRole.ADMIN)
  @Patch('races/:id')
  @DocsResponse('Race updated successfully', ProductBrandRace)
  @DocsErrors(400, 404)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateRaceDto) {
    return this.racesService.update(id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Delete('races/:id')
  @HttpCode(HttpStatus.OK)
  @DocsResponse('Race deleted successfully', ProductBrandRace)
  @DocsErrors(404)
  softRemove(@Param('id', ParseIntPipe) id: number) {
    return this.racesService.softRemove(id);
  }

  @Roles(UserRole.ADMIN)
  @Patch('races/:id/recover')
  @DocsResponse('Race recovered successfully', ProductBrandRace)
  @DocsErrors(400, 404)
  recover(@Param('id', ParseIntPipe) id: number) {
    return this.racesService.recover(id);
  }
}
