import { CanActivate, ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DatabaseService } from '../../database/database.service';
export declare class JwtAuthGuard implements CanActivate {
    private readonly jwtService;
    private readonly databaseService;
    constructor(jwtService: JwtService, databaseService: DatabaseService);
    canActivate(context: ExecutionContext): Promise<boolean>;
}
