import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Query,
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
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { SampleRequestsService } from './sample-requests.service';
import { QuerySampleRequestsDto } from './dto/query-sample-requests.dto';
import { UpdateSampleRequestDto } from './dto/update-sample-request.dto';
import { UpdateSampleRequestStatusDto } from './dto/update-sample-request-status.dto';
import {
  PaginatedSampleRequestsResponseDto,
  SampleRequestItemDto,
} from './dto/sample-request-response.dto';

@ApiTags('Sample Requests (Admin)')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/sample-requests')
export class AdminSampleRequestsController {
  constructor(private readonly sampleRequestsService: SampleRequestsService) {}

  @Get()
  @ApiOperation({
    summary: 'List sample requests (Admin)',
    description:
      'Returns paginated sample requests with server-side filtering by status, category, date, and text search.',
  })
  @ApiResponse({
    status: 200,
    type: PaginatedSampleRequestsResponseDto,
  })
  async findAll(
    @Query() query: QuerySampleRequestsDto,
  ): Promise<PaginatedSampleRequestsResponseDto> {
    return this.sampleRequestsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get sample request details by ID (Admin)',
    description:
      'Returns complete submission details, admin remarks, and status history audit timeline.',
  })
  @ApiResponse({
    status: 200,
    type: SampleRequestItemDto,
  })
  @ApiResponse({ status: 404, description: 'Sample request not found' })
  async findOne(@Param('id') id: string): Promise<SampleRequestItemDto> {
    return this.sampleRequestsService.findOne(id);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update customer contact or details (Admin)',
    description:
      'Allows authorized admins to edit customer contact coordinates, address, and admin remarks. Re-applies duplicate validation if mobile, email or category is modified.',
  })
  @ApiResponse({
    status: 200,
    type: SampleRequestItemDto,
  })
  @ApiResponse({
    status: 409,
    description: 'Duplicate collision with another existing request (SAMPLE_ALREADY_REQUESTED).',
  })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateSampleRequestDto,
    @Req() req: Request,
  ): Promise<SampleRequestItemDto> {
    const adminUser = (req as any).user;
    return this.sampleRequestsService.update(id, dto, adminUser?.id);
  }

  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Transition request status (Admin)',
    description:
      'Performs validated status transitions (OPEN->ACCEPTED, OPEN->REJECTED, ACCEPTED->CLOSED, ACCEPTED->REJECTED) and appends to audit history.',
  })
  @ApiResponse({
    status: 200,
    type: SampleRequestItemDto,
  })
  @ApiResponse({
    status: 409,
    description: 'Invalid transition or terminal state modification attempt.',
  })
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateSampleRequestStatusDto,
    @Req() req: Request,
  ): Promise<SampleRequestItemDto> {
    const adminUser = (req as any).user;
    return this.sampleRequestsService.updateStatus(id, dto, adminUser?.id);
  }
}

