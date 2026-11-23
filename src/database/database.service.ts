import {
    Injectable,
    OnModuleDestroy,
    OnModuleInit,
} from '@nestjs/common';
import { Pool, PoolClient, QueryResultRow } from 'pg';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
    private readonly pool: Pool;

    constructor() {
        if (!process.env.DATABASE_URL) {
            throw new Error('DATABASE_URL is missing');
        }

        this.pool = new Pool({
            connectionString: process.env.DATABASE_URL,
            max: 10,
            connectionTimeoutMillis: 30000,
            idleTimeoutMillis: 30000,
        });
    }

    async onModuleInit() {
        const result = await this.query<{ database_name: string }>(
            'SELECT current_database() AS database_name',
        );
        console.log('Neon connected:', result.rows[0].database_name);
    }

    query<T extends QueryResultRow = QueryResultRow>(
        sql: string,
        params: unknown[] = [],
    ) {
        return this.pool.query<T>(sql, params);
    }

    async ping(): Promise<boolean> {
        try {
            await this.query('SELECT 1');
            return true;
        } catch {
            return false;
        }
    }

    async getClient(): Promise<PoolClient> {
        return this.pool.connect();
    }

    async transaction<T>(callback: (client: PoolClient) => Promise<T>): Promise<T> {
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            const result = await callback(client);
            await client.query('COMMIT');
            return result;
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }

    private isPoolEnded = false;

    async onModuleDestroy() {
        if (!this.isPoolEnded && !this.pool.ended) {
            this.isPoolEnded = true;
            try {
                await this.pool.end();
            } catch {
                // Ignore idempotent end calls
            }
        }
    }
}
