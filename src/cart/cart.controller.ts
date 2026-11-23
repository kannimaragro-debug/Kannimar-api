import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { CartService } from './cart.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { CartResponseDto } from './dto/cart-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Shopping Cart')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('CUSTOMER')
@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  @ApiOperation({
    summary: "Get current customer's shopping cart",
    description:
      'Returns cart line items, exact line totals, subtotal, and distinct/total item quantities.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Shopping cart details',
    type: CartResponseDto,
  })
  async getCart(@CurrentUser('id') userId: string): Promise<CartResponseDto> {
    return this.cartService.getCart(userId);
  }

  @Post('items')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Add product to cart or increment quantity',
    description:
      'Prevents duplicate lines. Enforces max quantity 50 and active product availability.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Item added/updated, updated cart returned',
    type: CartResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Product inactive, quantity invalid or limit exceeded',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Product not found',
  })
  async addItem(
    @CurrentUser('id') userId: string,
    @Body() dto: AddCartItemDto,
    @Req() req: Request,
  ): Promise<CartResponseDto> {
    const ip =
      (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
    return this.cartService.addItem(userId, dto, ip);
  }

  @Patch('items/:id')
  @ApiOperation({ summary: 'Update quantity of an existing cart item' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Quantity updated, updated cart returned',
    type: CartResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid quantity or product inactive',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Cart item not found',
  })
  async updateItemQuantity(
    @CurrentUser('id') userId: string,
    @Param('id') itemId: string,
    @Body() dto: UpdateCartItemDto,
    @Req() req: Request,
  ): Promise<CartResponseDto> {
    const ip =
      (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
    return this.cartService.updateItemQuantity(userId, itemId, dto, ip);
  }

  @Delete('items/:id')
  @ApiOperation({ summary: 'Remove an item from the cart' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Item removed, updated cart returned',
    type: CartResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Cart item not found',
  })
  async removeItem(
    @CurrentUser('id') userId: string,
    @Param('id') itemId: string,
    @Req() req: Request,
  ): Promise<CartResponseDto> {
    const ip =
      (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
    return this.cartService.removeItem(userId, itemId, ip);
  }
}

