export declare enum PaymentMethod {
    UPI = "UPI",
    BANK_TRANSFER = "BANK_TRANSFER",
    CASH = "CASH",
    OTHER = "OTHER"
}
export declare enum PaymentStatus {
    PENDING = "PENDING",
    RECEIVED = "RECEIVED",
    REJECTED = "REJECTED",
    REFUNDED = "REFUNDED"
}
export declare class CreatePaymentDto {
    amount: number;
    method: PaymentMethod;
    referenceNumber?: string;
    receivedAt?: string;
    remark?: string;
}
export declare class VerifyPaymentDto {
    remark?: string;
}
export declare class PaymentActorDto {
    id: string;
    fullName: string;
    email: string;
}
export declare class PaymentResponseDto {
    id: string;
    orderId: string;
    amount: number;
    method: string;
    status: string;
    referenceNumber?: string | null;
    receivedAt?: Date | null;
    recordedBy?: PaymentActorDto | null;
    verifiedBy?: PaymentActorDto | null;
    verifiedAt?: Date | null;
    remark?: string | null;
    createdAt: Date;
    updatedAt: Date;
}
