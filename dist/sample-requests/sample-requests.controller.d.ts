import type { Request } from 'express';
import { SampleRequestsService } from './sample-requests.service';
import { CreateSampleRequestDto } from './dto/create-sample-request.dto';
export declare class SampleRequestsController {
    private readonly sampleRequestsService;
    constructor(sampleRequestsService: SampleRequestsService);
    create(dto: CreateSampleRequestDto, req: Request): Promise<{
        success: boolean;
        requestNumber: any;
        referenceId: any;
        message: string;
        data: import("./dto/sample-request-response.dto").SampleRequestItemDto;
    }>;
    getCategories(): Promise<import("pg").QueryResultRow[]>;
}
export declare class EnquiriesCompatibilityController {
    private readonly sampleRequestsService;
    constructor(sampleRequestsService: SampleRequestsService);
    createSample(dto: CreateSampleRequestDto, req: Request): Promise<{
        success: boolean;
        requestNumber: any;
        referenceId: any;
        message: string;
        data: import("./dto/sample-request-response.dto").SampleRequestItemDto;
    }>;
    createContact(body: any, req: Request): Promise<{
        success: boolean;
        requestNumber: any;
        referenceId: any;
        message: string;
        data: import("./dto/sample-request-response.dto").SampleRequestItemDto;
    }>;
}
