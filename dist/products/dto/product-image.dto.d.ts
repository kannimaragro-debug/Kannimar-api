export declare class ProductImageResponseDto {
    id: string;
    productId: string;
    cloudinaryPublicId: string;
    imageUrl: string;
    sortOrder: number;
    isPrimary: boolean;
    createdAt: Date;
}
export declare class UpdateProductImageDto {
    isPrimary?: boolean;
    sortOrder?: number;
}
export interface MulterFile {
    fieldname?: string;
    originalname?: string;
    encoding?: string;
    mimetype: string;
    size: number;
    buffer: Buffer;
}
