import { CustomersService } from './customers.service';
import { QueryCustomersDto } from './dto/query-customers.dto';
import { CustomerDetailDto, CustomerListResponseDto, CustomerOrdersResponseDto } from './dto/customer-response.dto';
export declare class AdminCustomersController {
    private readonly customersService;
    constructor(customersService: CustomersService);
    listCustomers(query: QueryCustomersDto): Promise<CustomerListResponseDto>;
    getCustomer(id: string): Promise<CustomerDetailDto>;
    getCustomerOrders(id: string, page?: number, limit?: number): Promise<CustomerOrdersResponseDto>;
}
