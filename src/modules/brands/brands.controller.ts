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
import { BrandsService } from './brands.service';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';
import { FindBrandsDto } from './dto/find-brands.dto';
import { ProductBrand } from './entities/product-brand.entity';
import { Public } from 'utils/decorators/public.decorator';
import { Roles } from 'utils/decorators/roles.decorator';
import { UserRole } from 'src/modules/users/enums/user-role.enum';
import { DocsResponse } from 'utils/decorators/docs-response.decorator';
import { DocsErrors } from 'utils/decorators/docs-errors.decorator';
import { ApiPaginated } from 'utils/decorators/docs-paginated.decorator';

@ApiTags('Brands')
@ApiBearerAuth('access-token')
@Controller()
export class BrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  @Public()
  @Get('products/:productId/brands')
  @ApiPaginated(ProductBrand)
  findAll(
    @Param('productId', ParseIntPipe) productId: number,
    @Query() query: FindBrandsDto,
  ) {
    return this.brandsService.findAll(
      { ...query, productId },
      this.brandsService.listConfig,
    );
  }

  @Public()
  @Get('brands/:id')
  @DocsResponse('Brand retrieved successfully', ProductBrand)
  @DocsErrors(404)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.brandsService.findOne(id);
  }

  @Roles(UserRole.ADMIN)
  @Post('products/:productId/brands')
  @DocsResponse('Brand created successfully', ProductBrand, { status: 201 })
  @DocsErrors(400, 404)
  create(
    @Param('productId', ParseIntPipe) productId: number,
    @Body() dto: CreateBrandDto,
  ) {
    return this.brandsService.create(productId, dto);
  }

  @Roles(UserRole.ADMIN)
  @Patch('brands/:id')
  @DocsResponse('Brand updated successfully', ProductBrand)
  @DocsErrors(400, 404)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateBrandDto) {
    return this.brandsService.update(id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Delete('brands/:id')
  @HttpCode(HttpStatus.OK)
  @DocsResponse('Brand deleted successfully', ProductBrand)
  @DocsErrors(404)
  softRemove(@Param('id', ParseIntPipe) id: number) {
    return this.brandsService.softRemove(id);
  }

  @Roles(UserRole.ADMIN)
  @Patch('brands/:id/recover')
  @DocsResponse('Brand recovered successfully', ProductBrand)
  @DocsErrors(400, 404)
  recover(@Param('id', ParseIntPipe) id: number) {
    return this.brandsService.recover(id);
  }
}
