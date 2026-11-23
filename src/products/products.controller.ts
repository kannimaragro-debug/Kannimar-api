import { Controller, Get, Header } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { CustomerProductResponseDto } from './dto/product-response.dto';

@ApiTags('Products (Customer)')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @Header('Cache-Control', 'public, max-age=120, stale-while-revalidate=60')
  @ApiOperation({
    summary: 'Get active products for customers (maximum 20)',
    description: 'Returns active products with public catalog information only.',
  })
  @ApiResponse({
    status: 200,
    description: 'List of active products',
    type: [CustomerProductResponseDto],
  })
  async getProducts(): Promise<CustomerProductResponseDto[]> {
    return this.productsService.getCustomerProducts();
  }
}

