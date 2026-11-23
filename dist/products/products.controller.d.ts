import { ProductsService } from './products.service';
import { CustomerProductResponseDto } from './dto/product-response.dto';
export declare class ProductsController {
    private readonly productsService;
    constructor(productsService: ProductsService);
    getProducts(): Promise<CustomerProductResponseDto[]>;
}
