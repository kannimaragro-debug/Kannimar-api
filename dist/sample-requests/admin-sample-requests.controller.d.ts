import type { Request } from 'express';
import { SampleRequestsService } from './sample-requests.service';
import { QuerySampleRequestsDto } from './dto/query-sample-requests.dto';
import { UpdateSampleRequestDto } from './dto/update-sample-request.dto';
import { UpdateSampleRequestStatusDto } from './dto/update-sample-request-status.dto';
import { PaginatedSampleRequestsResponseDto, SampleRequestItemDto } from './dto/sample-request-response.dto';
export declare class AdminSampleRequestsController {
    private readonly sampleRequestsService;
    constructor(sampleRequestsService: SampleRequestsService);
    findAll(query: QuerySampleRequestsDto): Promise<PaginatedSampleRequestsResponseDto>;
    findOne(id: string): Promise<SampleRequestItemDto>;
    update(id: string, dto: UpdateSampleRequestDto, req: Request): Promise<SampleRequestItemDto>;
    updateStatus(id: string, dto: UpdateSampleRequestStatusDto, req: Request): Promise<SampleRequestItemDto>;
}
