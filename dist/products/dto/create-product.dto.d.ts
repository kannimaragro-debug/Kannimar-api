export declare class CreateProductDto {
    productName: string;
    productCode: string;
    description?: string;
    unitPrice: number;
    gstMode?: 'GST_INCLUDED' | 'GST_EXCLUDED';
    gstPercentage?: number;
    hsnCode?: string;
    isActive?: boolean;
    remark?: string;
    image?: string;
}
