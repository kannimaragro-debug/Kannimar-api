import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { AuthModule } from '../auth/auth.module';
import { SampleRequestsService } from './sample-requests.service';
import {
  SampleRequestsController,
  EnquiriesCompatibilityController,
} from './sample-requests.controller';
import { AdminSampleRequestsController } from './admin-sample-requests.controller';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [
    SampleRequestsController,
    EnquiriesCompatibilityController,
    AdminSampleRequestsController,
  ],
  providers: [SampleRequestsService],
  exports: [SampleRequestsService],
})
export class SampleRequestsModule {}
