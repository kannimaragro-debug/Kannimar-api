import type { Request } from 'express';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { UpdateProductStatusDto } from './dto/update-product-status.dto';
import { QueryProductsDto } from './dto/query-products.dto';
import { AdminProductResponseDto, AdminProductsListResponseDto } from './dto/product-response.dto';
import type { MulterFile } from './dto/product-image.dto';
import { ProductImageResponseDto, UpdateProductImageDto } from './dto/product-image.dto';
export declare class AdminProductsController {
    private readonly productsService;
    constructor(productsService: ProductsService);
    listProducts(query: QueryProductsDto): Promise<AdminProductsListResponseDto>;
    createProduct(dto: CreateProductDto, adminUserId: string, req: Request): Promise<AdminProductResponseDto>;
    getProduct(id: string): Promise<AdminProductResponseDto>;
    updateProduct(id: string, dto: UpdateProductDto, adminUserId: string, req: Request): Promise<AdminProductResponseDto>;
    updateStatus(id: string, dto: UpdateProductStatusDto, adminUserId: string, req: Request): Promise<AdminProductResponseDto>;
    uploadImage(id: string, file: MulterFile, isPrimaryQuery?: string, isPrimaryBody?: string | boolean, adminUserId?: string, req?: Request): Promise<ProductImageResponseDto>;
    getImages(id: string): Promise<ProductImageResponseDto[]>;
    updateImage(id: string, imageId: string, dto: UpdateProductImageDto, adminUserId: string, req: Request): Promise<ProductImageResponseDto>;
    deleteImage(id: string, imageId: string, adminUserId: string, req: Request): Promise<{
        success: boolean;
        message: string;
    }>;
}
