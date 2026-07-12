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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { multerStorage } from 'config/multer.config';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { FindCategoriesDto } from './dto/find-categories.dto';
import { Category } from './entities/category.entity';
import { Public } from 'utils/decorators/public.decorator';
import { Roles } from 'utils/decorators/roles.decorator';
import { UserRole } from 'src/modules/users/enums/user-role.enum';
import { DocsResponse } from 'utils/decorators/docs-response.decorator';
import { DocsErrors } from 'utils/decorators/docs-errors.decorator';
import { ApiPaginated } from 'utils/decorators/docs-paginated.decorator';

@ApiTags('Categories')
@ApiBearerAuth('access-token')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Public()
  @Get()
  @ApiPaginated(Category)
  findAll(@Query() query: FindCategoriesDto) {
    const { parentOf, ...rest } = query;
    return this.categoriesService.findAllWithParentOf({ ...rest }, parentOf);
  }

  @Public()
  @Get(':slug')
  @DocsResponse('Category retrieved successfully', Category)
  @DocsErrors(404)
  findOneBySlug(@Param('slug') slug: string) {
    return this.categoriesService.findOneBySlug(slug);
  }

  @Roles(UserRole.ADMIN)
  @Post()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('image', { storage: multerStorage('categories') }))
  @DocsResponse('Category created successfully', Category, { status: 201 })
  @DocsErrors(400, 404, 409)
  create(
    @Body() dto: CreateCategoryDto,
    @UploadedFile() image?: Express.Multer.File,
  ) {
    return this.categoriesService.create(dto, image);
  }

  @Roles(UserRole.ADMIN)
  @Patch(':id')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('image', { storage: multerStorage('categories') }))
  @DocsResponse('Category updated successfully', Category)
  @DocsErrors(400, 404, 409)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCategoryDto,
    @UploadedFile() image?: Express.Multer.File,
  ) {
    return this.categoriesService.update(id, dto, image);
  }

  @Roles(UserRole.ADMIN)
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @DocsResponse('Category deleted successfully', Category)
  @DocsErrors(404)
  softRemove(@Param('id', ParseIntPipe) id: number) {
    return this.categoriesService.softRemove(id);
  }

  @Roles(UserRole.ADMIN)
  @Patch(':id/recover')
  @DocsResponse('Category recovered successfully', Category)
  @DocsErrors(400, 404)
  recover(@Param('id', ParseIntPipe) id: number) {
    return this.categoriesService.recover(id);
  }
}
