import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { SampleRequestsService } from './sample-requests.service';
import { CreateSampleRequestDto } from './dto/create-sample-request.dto';

@ApiTags('Sample Requests')
@Controller('sample-requests')
export class SampleRequestsController {
  constructor(private readonly sampleRequestsService: SampleRequestsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Submit a new product evaluation sample request',
    description:
      'Public endpoint allowing potential clients to submit a sample request for a specific product category. Enforces strict category-level duplicate prevention for mobile and email.',
  })
  @ApiResponse({
    status: 201,
    description: 'Sample request successfully registered and assigned reference ID.',
  })
  @ApiResponse({
    status: 409,
    description: 'Duplicate request for this category (SAMPLE_ALREADY_REQUESTED).',
  })
  async create(@Body() dto: CreateSampleRequestDto, @Req() req: Request) {
    const user = (req as any).user;
    return this.sampleRequestsService.create(dto, user?.id);
  }

  @Get('categories')
  @ApiOperation({
    summary: 'Get active sample categories',
    description: 'Retrieves authoritative master categories for sample requests.',
  })
  async getCategories() {
    return this.sampleRequestsService.getCategories();
  }
}

/**
 * Controller for legacy and backward-compatible /api/v1/enquiries routes
 */
@ApiTags('Enquiries')
@Controller('v1/enquiries')
export class EnquiriesCompatibilityController {
  constructor(private readonly sampleRequestsService: SampleRequestsService) {}

  @Post('sample')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Legacy sample submission endpoint' })
  async createSample(@Body() dto: CreateSampleRequestDto, @Req() req: Request) {
    const user = (req as any).user;
    return this.sampleRequestsService.create(dto, user?.id);
  }

  @Post('contact')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Commercial contact enquiry submission' })
  async createContact(@Body() body: any, @Req() req: Request) {
    // If contact enquiry provides category or message, route to sample request service with category fallback
    const dto: CreateSampleRequestDto = {
      fullName: body.fullName,
      companyName: body.companyName,
      email: body.email,
      phone: body.phone,
      categoryId: body.categoryId || 'cat-1',
      intendedApplication: body.subject || 'Commercial General Inquiry',
      message: body.message,
      company_website_hp: body.website_hp,
    };
    const user = (req as any).user;
    return this.sampleRequestsService.create(dto, user?.id);
  }
}

