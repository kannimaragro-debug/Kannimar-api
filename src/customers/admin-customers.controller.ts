import {
  Controller,
  Get,
  HttpStatus,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CustomersService } from './customers.service';
import { QueryCustomersDto } from './dto/query-customers.dto';
import {
  CustomerDetailDto,
  CustomerListResponseDto,
  CustomerOrdersResponseDto,
} from './dto/customer-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Customers (Admin)')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/customers')
export class AdminCustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Get()
  @ApiOperation({
    summary: 'List customers with pagination and search (Admin only)',
    description:
      'Search by customer name, mobile number, email, or customer code. Sorted newest first. Excludes non-customer accounts.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Paginated customer list',
    type: CustomerListResponseDto,
  })
  async listCustomers(
    @Query() query: QueryCustomersDto,
  ): Promise<CustomerListResponseDto> {
    return this.customersService.getCustomers(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'View customer details by ID (Admin only)',
    description: 'View-only customer profile and address records.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Customer profile',
    type: CustomerDetailDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Customer not found',
  })
  async getCustomer(@Param('id') id: string): Promise<CustomerDetailDto> {
    return this.customersService.getCustomerById(id);
  }

  @Get(':id/orders')
  @ApiOperation({
    summary: "View customer's order history (Admin only)",
    description: 'Returns orders placed by the specified customer.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Customer order history',
    type: CustomerOrdersResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Customer not found',
  })
  async getCustomerOrders(
    @Param('id') id: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ): Promise<CustomerOrdersResponseDto> {
    return this.customersService.getCustomerOrders(id, page, limit);
  }
}

