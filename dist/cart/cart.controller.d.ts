import type { Request } from 'express';
import { CartService } from './cart.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { CartResponseDto } from './dto/cart-response.dto';
export declare class CartController {
    private readonly cartService;
    constructor(cartService: CartService);
    getCart(userId: string): Promise<CartResponseDto>;
    addItem(userId: string, dto: AddCartItemDto, req: Request): Promise<CartResponseDto>;
    updateItemQuantity(userId: string, itemId: string, dto: UpdateCartItemDto, req: Request): Promise<CartResponseDto>;
    removeItem(userId: string, itemId: string, req: Request): Promise<CartResponseDto>;
}
