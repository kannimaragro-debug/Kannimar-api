import { OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PoolClient, QueryResultRow } from 'pg';
export declare class DatabaseService implements OnModuleInit, OnModuleDestroy {
    private readonly pool;
    constructor();
    onModuleInit(): Promise<void>;
    query<T extends QueryResultRow = QueryResultRow>(sql: string, params?: unknown[]): Promise<import("pg").QueryResult<T>>;
    ping(): Promise<boolean>;
    getClient(): Promise<PoolClient>;
    transaction<T>(callback: (client: PoolClient) => Promise<T>): Promise<T>;
    private isPoolEnded;
    onModuleDestroy(): Promise<void>;
}
