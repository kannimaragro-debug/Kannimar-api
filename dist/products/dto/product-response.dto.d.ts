export declare class ProductImageDto {
    id: string;
    cloudinaryPublicId: string;
    imageUrl: string;
    sortOrder: number;
}
export declare class AdminProductResponseDto {
    id: string;
    productCode: string;
    productName: string;
    description: string;
    unitPrice: number;
    currency: string;
    gstMode: 'GST_INCLUDED' | 'GST_EXCLUDED';
    gstPercentage: number;
    hsnCode: string | null;
    isActive: boolean;
    inactiveRemark: string | null;
    images: ProductImageDto[];
    createdBy: string | null;
    updatedBy: string | null;
    createdAt: Date;
    updatedAt: Date;
}
export declare class AdminProductsListResponseDto {
    totalRecords: number;
    totalPages: number;
    currentPage: number;
    pageSize: number;
    products: AdminProductResponseDto[];
}
export declare class CustomerProductResponseDto {
    id: string;
    productCode: string;
    name: string;
    description: string;
    unitPrice: number;
    currency: string;
    gstMode: 'GST_INCLUDED' | 'GST_EXCLUDED';
    gstPercentage: number;
    hsnCode: string | null;
    images: string[];
}
