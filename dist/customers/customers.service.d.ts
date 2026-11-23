import { DatabaseService } from '../database/database.service';
import { QueryCustomersDto } from './dto/query-customers.dto';
import { CustomerDetailDto, CustomerListResponseDto, CustomerOrdersResponseDto } from './dto/customer-response.dto';
export declare class CustomersService {
    private readonly databaseService;
    constructor(databaseService: DatabaseService);
    getCustomers(query: QueryCustomersDto): Promise<CustomerListResponseDto>;
    getCustomerById(id: string): Promise<CustomerDetailDto>;
    getCustomerOrders(customerId: string, page?: number, limit?: number): Promise<CustomerOrdersResponseDto>;
}
