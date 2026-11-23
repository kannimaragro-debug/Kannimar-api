import { DatabaseService } from '../database/database.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { CartResponseDto } from './dto/cart-response.dto';
export declare const MAX_CART_ITEM_QUANTITY = 50;
export declare class CartService {
    private readonly databaseService;
    constructor(databaseService: DatabaseService);
    getOrCreateCartId(userId: string): Promise<string>;
    getCart(userId: string): Promise<CartResponseDto>;
    addItem(userId: string, dto: AddCartItemDto, ip?: string): Promise<CartResponseDto>;
    updateItemQuantity(userId: string, itemId: string, dto: UpdateCartItemDto, ip?: string): Promise<CartResponseDto>;
    removeItem(userId: string, itemId: string, ip?: string): Promise<CartResponseDto>;
}
