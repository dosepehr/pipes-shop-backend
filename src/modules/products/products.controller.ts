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
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { FilesInterceptor } from '@nestjs/platform-express';
import { multerStorage } from 'config/multer.config';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { FindProductsDto } from './dto/find-products.dto';
import { Product } from './entities/product.entity';
import { Public } from 'utils/decorators/public.decorator';
import { Roles } from 'utils/decorators/roles.decorator';
import { UserRole } from 'src/modules/users/enums/user-role.enum';
import { DocsResponse } from 'utils/decorators/docs-response.decorator';
import { DocsErrors } from 'utils/decorators/docs-errors.decorator';
import { ApiPaginated } from 'utils/decorators/docs-paginated.decorator';

@ApiTags('Products')
@ApiBearerAuth('access-token')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Public()
  @Get()
  @ApiPaginated(Product)
  findAll(@Query() query: FindProductsDto) {
    return this.productsService.findAll(
      { ...query },
      this.productsService.listConfig,
    );
  }

  @Public()
  @Get(':slug')
  @DocsResponse('Product retrieved successfully', Product)
  @DocsErrors(404)
  findOneBySlug(@Param('slug') slug: string) {
    return this.productsService.findOneBySlug(slug);
  }

  @Roles(UserRole.ADMIN)
  @Post()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('images', 10, { storage: multerStorage('products') }))
  @DocsResponse('Product created successfully', Product, { status: 201 })
  @DocsErrors(400, 404, 409)
  create(
    @Body() dto: CreateProductDto,
    @UploadedFiles() images?: Express.Multer.File[],
  ) {
    return this.productsService.create(dto, images);
  }

  @Roles(UserRole.ADMIN)
  @Patch(':id')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('images', 10, { storage: multerStorage('products') }))
  @DocsResponse('Product updated successfully', Product)
  @DocsErrors(400, 404, 409)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductDto,
    @UploadedFiles() images?: Express.Multer.File[],
  ) {
    return this.productsService.update(id, dto, images);
  }

  @Roles(UserRole.ADMIN)
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @DocsResponse('Product deleted successfully', Product)
  @DocsErrors(404)
  softRemove(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.softRemove(id);
  }

  @Roles(UserRole.ADMIN)
  @Patch(':id/recover')
  @DocsResponse('Product recovered successfully', Product)
  @DocsErrors(400, 404)
  recover(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.recover(id);
  }
}
