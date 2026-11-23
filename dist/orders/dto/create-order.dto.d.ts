export declare class DeliveryAddressInputDto {
    recipientName: string;
    mobile: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postalCode: string;
    country?: string;
}
export declare class CreateOrderDto {
    idempotencyKey: string;
    addressId?: string;
    deliveryAddress?: DeliveryAddressInputDto;
}
