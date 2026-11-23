export declare class StatusHistoryItemDto {
    id: string;
    sampleRequestId: string;
    previousStatus: string | null;
    newStatus: string;
    remarks: string | null;
    changedByAdminId: string | null;
    adminName?: string | null;
    createdAt: string;
}
export declare class SampleRequestItemDto {
    id: string;
    requestNumber: string;
    customerName: string;
    companyName: string | null;
    email: string;
    mobile: string;
    categoryId: string;
    categoryName: string;
    productName: string | null;
    quantity: string | null;
    quantityUnit: string | null;
    intendedApplication: string | null;
    address: string | null;
    country: string | null;
    state: string | null;
    city: string | null;
    message: string | null;
    status: string;
    rejectionReason: string | null;
    adminRemarks: string | null;
    acceptedAt: string | null;
    deliveredAt: string | null;
    rejectedAt: string | null;
    createdAt: string;
    updatedAt: string;
    statusHistory?: StatusHistoryItemDto[];
}
export declare class PaginatedSampleRequestsResponseDto {
    items: SampleRequestItemDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}
