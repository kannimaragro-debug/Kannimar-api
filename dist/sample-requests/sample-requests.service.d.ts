import { DatabaseService } from '../database/database.service';
import { CreateSampleRequestDto } from './dto/create-sample-request.dto';
import { QuerySampleRequestsDto } from './dto/query-sample-requests.dto';
import { UpdateSampleRequestDto } from './dto/update-sample-request.dto';
import { UpdateSampleRequestStatusDto } from './dto/update-sample-request-status.dto';
import { PaginatedSampleRequestsResponseDto, SampleRequestItemDto } from './dto/sample-request-response.dto';
export declare const DUPLICATE_SAMPLE_ERROR: {
    statusCode: number;
    error: string;
    code: string;
    message: string;
};
export declare class SampleRequestsService {
    private readonly databaseService;
    constructor(databaseService: DatabaseService);
    private formatItem;
    private generateRequestNumber;
    create(dto: CreateSampleRequestDto, userId?: string): Promise<{
        success: boolean;
        requestNumber: any;
        referenceId: any;
        message: string;
        data: SampleRequestItemDto;
    }>;
    findAll(query: QuerySampleRequestsDto): Promise<PaginatedSampleRequestsResponseDto>;
    findOne(id: string): Promise<SampleRequestItemDto>;
    update(id: string, dto: UpdateSampleRequestDto, adminId?: string): Promise<SampleRequestItemDto>;
    updateStatus(id: string, dto: UpdateSampleRequestStatusDto, adminId?: string): Promise<SampleRequestItemDto>;
    getCategories(): Promise<import("pg").QueryResultRow[]>;
}
