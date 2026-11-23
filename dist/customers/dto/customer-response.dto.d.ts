export declare class CustomerSummaryDto {
    id: string;
    userCode: string;
    fullName: string;
    mobile: string;
    email: string;
    isActive: boolean;
    createdAt: Date;
}
export declare class CustomerAddressDto {
    id: string;
    recipientName: string;
    mobile: string;
    line1: string;
    line2: string | null;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    isDefault: boolean;
}
export declare class CustomerDetailDto extends CustomerSummaryDto {
    role: 'CUSTOMER';
    updatedAt: Date;
    addresses: CustomerAddressDto[];
}
export declare class CustomerListResponseDto {
    totalRecords: number;
    totalPages: number;
    currentPage: number;
    pageSize: number;
    customers: CustomerSummaryDto[];
}
export declare class CustomerOrderSummaryDto {
    id: string;
    orderNumber: string;
    status: string;
    totalAmount: number;
    currency: string;
    itemsCount: number;
    createdAt: Date;
}
export declare class CustomerOrdersResponseDto {
    totalRecords: number;
    totalPages: number;
    currentPage: number;
    pageSize: number;
    orders: CustomerOrderSummaryDto[];
}
