import { DatabaseService } from '../database/database.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { UpdateProductStatusDto } from './dto/update-product-status.dto';
import { QueryProductsDto } from './dto/query-products.dto';
import { AdminProductResponseDto, AdminProductsListResponseDto, CustomerProductResponseDto } from './dto/product-response.dto';
import { MulterFile, ProductImageResponseDto, UpdateProductImageDto } from './dto/product-image.dto';
export declare class ProductsService {
    private readonly databaseService;
    private readonly cloudinaryService;
    constructor(databaseService: DatabaseService, cloudinaryService: CloudinaryService);
    private formatAdminProduct;
    createProduct(dto: CreateProductDto, adminUserId: string, ip?: string): Promise<AdminProductResponseDto>;
    getAdminProducts(query: QueryProductsDto): Promise<AdminProductsListResponseDto>;
    getProductById(id: string): Promise<AdminProductResponseDto>;
    updateProduct(id: string, dto: UpdateProductDto, adminUserId: string, ip?: string): Promise<AdminProductResponseDto>;
    updateProductStatus(id: string, dto: UpdateProductStatusDto, adminUserId: string, ip?: string): Promise<AdminProductResponseDto>;
    getCustomerProducts(): Promise<CustomerProductResponseDto[]>;
    private isValidUuid;
    private validateImageFile;
    uploadProductImage(productId: string, file: MulterFile, isPrimary?: boolean, adminUserId?: string, ip?: string): Promise<ProductImageResponseDto>;
    getProductImages(productId: string): Promise<ProductImageResponseDto[]>;
    updateProductImage(productId: string, imageId: string, dto: UpdateProductImageDto, adminUserId?: string, ip?: string): Promise<ProductImageResponseDto>;
    deleteProductImage(productId: string, imageId: string, adminUserId?: string, ip?: string): Promise<{
        success: boolean;
        message: string;
    }>;
}
