import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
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
import { NotificationsService } from './services/notifications.service';
import { QueryNotificationsDto } from './dto/query-notifications.dto';
import {
  NotificationDetailsDto,
  NotificationListResponseDto,
} from './dto/notification-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Notifications (Admin)')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/notifications')
export class AdminNotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({
    summary: 'List outbox notifications (Admin only)',
    description:
      'Paginated list of notification jobs with channel, status, and order filters.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Paginated notifications list',
    type: NotificationListResponseDto,
  })
  async getNotifications(
    @Query() query: QueryNotificationsDto,
  ): Promise<NotificationListResponseDto> {
    return this.notificationsService.getNotifications(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'View notification job details (Admin only)',
    description:
      'Returns complete notification payload, provider message ID, failure category, and timestamps.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Notification job details',
    type: NotificationDetailsDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Notification not found',
  })
  async getNotificationById(
    @Param('id') id: string,
  ): Promise<NotificationDetailsDto> {
    return this.notificationsService.getNotificationById(id);
  }

  @Post(':id/retry')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Manually retry a failed notification job (Admin only)',
    description:
      'Resets eligible FAILED notification jobs to PENDING for immediate reprocessing and logs the action in audit_logs.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Notification reset to PENDING for reprocessing',
    type: NotificationDetailsDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Notification is not in FAILED status',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Notification not found',
  })
  async retryNotification(
    @Param('id') id: string,
    @CurrentUser('id') adminUserId: string,
    @Req() req: Request,
  ): Promise<NotificationDetailsDto> {
    const ip =
      (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
    return this.notificationsService.retryNotification(id, adminUserId, ip);
  }
}

