export declare class CartItemResponseDto {
    id: string;
    productId: string;
    productCode: string;
    productName: string;
    imageUrl: string | null;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    gstMode?: 'GST_INCLUDED' | 'GST_EXCLUDED';
    gstPercentage?: number;
    hsnCode?: string | null;
    taxableAmount?: number;
    gstAmount?: number;
    isActive: boolean;
}
export declare class CartResponseDto {
    id: string;
    distinctProductCount: number;
    totalItemQuantity: number;
    subtotal: number;
    grandTotal: number;
    totalTaxableAmount?: number;
    totalGstAmount?: number;
    items: CartItemResponseDto[];
}
