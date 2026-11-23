export declare enum SampleRequestStatus {
    OPEN = "OPEN",
    ACCEPTED = "ACCEPTED",
    CLOSED = "CLOSED",
    REJECTED = "REJECTED"
}
export declare class QuerySampleRequestsDto {
    page?: number;
    limit?: number;
    search?: string;
    status?: SampleRequestStatus;
    categoryId?: string;
    fromDate?: string;
    toDate?: string;
}
