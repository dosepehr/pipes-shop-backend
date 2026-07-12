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
import { SpecsService } from './specs.service';
import { CreateSpecDto } from './dto/create-spec.dto';
import { UpdateSpecDto } from './dto/update-spec.dto';
import { FindSpecsDto } from './dto/find-specs.dto';
import { ProductSpec } from './entities/product-spec.entity';
import { Public } from 'utils/decorators/public.decorator';
import { Roles } from 'utils/decorators/roles.decorator';
import { UserRole } from 'src/modules/users/enums/user-role.enum';
import { DocsResponse } from 'utils/decorators/docs-response.decorator';
import { DocsErrors } from 'utils/decorators/docs-errors.decorator';
import { ApiPaginated } from 'utils/decorators/docs-paginated.decorator';

@ApiTags('Specs')
@ApiBearerAuth('access-token')
@Controller()
export class SpecsController {
  constructor(private readonly specsService: SpecsService) {}

  @Public()
  @Get('races/:raceId/specs')
  @ApiPaginated(ProductSpec)
  findAll(
    @Param('raceId', ParseIntPipe) raceId: number,
    @Query() query: FindSpecsDto,
  ) {
    return this.specsService.findAll(
      { ...query, raceId },
      this.specsService.listConfig,
    );
  }

  @Public()
  @Get('specs/:id')
  @DocsResponse('Spec retrieved successfully', ProductSpec)
  @DocsErrors(404)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.specsService.findOne(id);
  }

  @Roles(UserRole.ADMIN)
  @Post('races/:raceId/specs')
  @DocsResponse('Spec created successfully', ProductSpec, { status: 201 })
  @DocsErrors(400, 404)
  create(
    @Param('raceId', ParseIntPipe) raceId: number,
    @Body() dto: CreateSpecDto,
  ) {
    return this.specsService.create(raceId, dto);
  }

  @Roles(UserRole.ADMIN)
  @Patch('specs/:id')
  @DocsResponse('Spec updated successfully', ProductSpec)
  @DocsErrors(400, 404)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateSpecDto) {
    return this.specsService.update(id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Delete('specs/:id')
  @HttpCode(HttpStatus.OK)
  @DocsResponse('Spec deleted successfully', ProductSpec)
  @DocsErrors(404)
  softRemove(@Param('id', ParseIntPipe) id: number) {
    return this.specsService.softRemove(id);
  }

  @Roles(UserRole.ADMIN)
  @Patch('specs/:id/recover')
  @DocsResponse('Spec recovered successfully', ProductSpec)
  @DocsErrors(400, 404)
  recover(@Param('id', ParseIntPipe) id: number) {
    return this.specsService.recover(id);
  }
}
