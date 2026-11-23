import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { UpdateProductStatusDto } from './dto/update-product-status.dto';
import { QueryProductsDto } from './dto/query-products.dto';
import {
  AdminProductResponseDto,
  AdminProductsListResponseDto,
} from './dto/product-response.dto';
import type { MulterFile } from './dto/product-image.dto';
import {
  ProductImageResponseDto,
  UpdateProductImageDto,
} from './dto/product-image.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Products (Admin)')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/products')
export class AdminProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @ApiOperation({
    summary: 'List products with search, status filters and pagination',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Paginated list of products',
    type: AdminProductsListResponseDto,
  })
  async listProducts(
    @Query() query: QueryProductsDto,
  ): Promise<AdminProductsListResponseDto> {
    return this.productsService.getAdminProducts(query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Add a new product (enforces maximum 20 active products)',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Product created successfully',
    type: AdminProductResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Validation failed or 20 active product limit exceeded',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Product code already exists',
  })
  async createProduct(
    @Body() dto: CreateProductDto,
    @CurrentUser('id') adminUserId: string,
    @Req() req: Request,
  ): Promise<AdminProductResponseDto> {
    const ip =
      (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
    return this.productsService.createProduct(dto, adminUserId, ip);
  }

  @Get(':id')
  @ApiOperation({ summary: 'View product details by ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Product details',
    type: AdminProductResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Product not found',
  })
  async getProduct(@Param('id') id: string): Promise<AdminProductResponseDto> {
    return this.productsService.getProductById(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edit product details' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Product updated successfully',
    type: AdminProductResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Product not found',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'New product code already in use',
  })
  async updateProduct(
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
    @CurrentUser('id') adminUserId: string,
    @Req() req: Request,
  ): Promise<AdminProductResponseDto> {
    const ip =
      (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
    return this.productsService.updateProduct(id, dto, adminUserId, ip);
  }

  @Patch(':id/status')
  @ApiOperation({
    summary: 'Activate or deactivate product with remark validation',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Product status updated',
    type: AdminProductResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Missing deactivation remark or active product limit exceeded',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Product not found',
  })
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateProductStatusDto,
    @CurrentUser('id') adminUserId: string,
    @Req() req: Request,
  ): Promise<AdminProductResponseDto> {
    const ip =
      (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
    return this.productsService.updateProductStatus(id, dto, adminUserId, ip);
  }

  @Post(':id/images')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload product image (Admin only)',
    description:
      'Uploads an image (JPEG, PNG, WebP up to 5 MB) to Cloudinary and saves metadata. Max 5 images per product.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        isPrimary: {
          type: 'boolean',
        },
      },
      required: ['file'],
    },
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Product image uploaded successfully',
    type: ProductImageResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid MIME type, invalid magic bytes, size > 5MB, or image limit exceeded',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Product not found',
  })
  async uploadImage(
    @Param('id') id: string,
    @UploadedFile() file: MulterFile,
    @Query('isPrimary') isPrimaryQuery?: string,
    @Body('isPrimary') isPrimaryBody?: string | boolean,
    @CurrentUser('id') adminUserId?: string,
    @Req() req?: Request,
  ): Promise<ProductImageResponseDto> {
    const isPrimary =
      isPrimaryQuery === 'true' ||
      isPrimaryBody === true ||
      isPrimaryBody === 'true';
    const ip =
      (req?.headers?.['x-forwarded-for'] as string) || req?.socket?.remoteAddress;
    return this.productsService.uploadProductImage(
      id,
      file,
      isPrimary,
      adminUserId,
      ip,
    );
  }

  @Get(':id/images')
  @ApiOperation({
    summary: 'List product images (Admin only)',
    description: 'Returns all images for a product ordered by sort order.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of product images',
    type: [ProductImageResponseDto],
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Product not found',
  })
  async getImages(
    @Param('id') id: string,
  ): Promise<ProductImageResponseDto[]> {
    return this.productsService.getProductImages(id);
  }

  @Patch(':id/images/:imageId')
  @ApiOperation({
    summary: 'Update product image (Admin only)',
    description:
      'Set an image as primary or update its display sort order.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Updated product image details',
    type: ProductImageResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Product or image not found',
  })
  async updateImage(
    @Param('id') id: string,
    @Param('imageId') imageId: string,
    @Body() dto: UpdateProductImageDto,
    @CurrentUser('id') adminUserId: string,
    @Req() req: Request,
  ): Promise<ProductImageResponseDto> {
    const ip =
      (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
    return this.productsService.updateProductImage(
      id,
      imageId,
      dto,
      adminUserId,
      ip,
    );
  }

  @Delete(':id/images/:imageId')
  @ApiOperation({
    summary: 'Delete product image (Admin only)',
    description:
      'Deletes image record and purges asset from Cloudinary with durable cleanup.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Image deleted successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Product or image not found',
  })
  async deleteImage(
    @Param('id') id: string,
    @Param('imageId') imageId: string,
    @CurrentUser('id') adminUserId: string,
    @Req() req: Request,
  ): Promise<{ success: boolean; message: string }> {
    const ip =
      (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
    return this.productsService.deleteProductImage(
      id,
      imageId,
      adminUserId,
      ip,
    );
  }
}

