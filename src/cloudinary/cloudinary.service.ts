import {
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class CloudinaryService implements OnModuleInit {
  private readonly logger = new Logger(CloudinaryService.name);
  private isConfigured = false;

  constructor(private readonly databaseService: DatabaseService) {}

  onModuleInit() {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (cloudName && apiKey && apiSecret) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true,
      });
      this.isConfigured = true;
      this.logger.log('Cloudinary successfully configured');
    } else {
      this.logger.warn(
        'Cloudinary credentials not fully configured; CloudinaryService will operate in mock/fallback mode for tests.',
      );
    }
  }

  get isEnabled(): boolean {
    return this.isConfigured;
  }

  /**
   * Upload an image buffer to Cloudinary in a dedicated product images folder
   */
  async uploadImage(
    fileBuffer: Buffer,
    options: { folder?: string; publicId?: string; mimeType?: string } = {},
  ): Promise<{ publicId: string; secureUrl: string }> {
    const folder = options.folder || 'kannimar/products';

    if (!this.isConfigured) {
      // Offline / Test mock fallback
      const mockPublicId = `${folder}/${options.publicId || 'mock_' + Date.now()}`;
      const mockUrl = `https://res.cloudinary.com/mock-cloud/image/upload/v1/${mockPublicId}.jpg`;
      return {
        publicId: mockPublicId,
        secureUrl: mockUrl,
      };
    }

    return new Promise((resolve, reject) => {
      const uploadOptions: Record<string, any> = {
        folder,
        resource_type: 'image',
      };
      if (options.publicId) {
        uploadOptions.public_id = options.publicId;
      }

      const stream = cloudinary.uploader.upload_stream(
        uploadOptions,
        (error, result: UploadApiResponse | undefined) => {
          if (error || !result) {
            this.logger.error('Cloudinary upload stream failed:', error?.message);
            return reject(
              new InternalServerErrorException('Image upload to Cloudinary failed'),
            );
          }
          resolve({
            publicId: result.public_id,
            secureUrl: result.secure_url,
          });
        },
      );

      stream.end(fileBuffer);
    });
  }

  /**
   * Delete an image asset from Cloudinary by its public ID
   */
  async deleteImage(publicId: string): Promise<boolean> {
    if (!publicId) return false;

    if (!this.isConfigured) {
      return true;
    }

    try {
      const result = await cloudinary.uploader.destroy(publicId, {
        resource_type: 'image',
        invalidate: true,
      });
      return result.result === 'ok' || result.result === 'not found';
    } catch (err: any) {
      this.logger.error(`Failed to delete Cloudinary asset ${publicId}:`, err?.message);
      return false;
    }
  }

  /**
   * Queue failed deletion for durable cleanup
   */
  async queueForDeletion(publicId: string, error?: string): Promise<void> {
    try {
      await this.databaseService.query(
        `INSERT INTO cloudinary_deletion_queue (cloudinary_public_id, last_error)
         VALUES ($1, $2)`,
        [publicId, error || 'Failed initial deletion'],
      );
    } catch (e: any) {
      this.logger.error(`Could not queue deletion for ${publicId}:`, e?.message);
    }
  }

  /**
   * Process pending deletions from durable cleanup queue
   */
  async processDeletionQueue(limit = 10): Promise<number> {
    if (!this.isConfigured) return 0;

    const items = await this.databaseService.query<{
      id: string;
      cloudinary_public_id: string;
      attempts: number;
    }>(
      `SELECT id, cloudinary_public_id, attempts
       FROM cloudinary_deletion_queue
       WHERE status IN ('PENDING', 'FAILED') AND next_attempt_at <= now()
       ORDER BY created_at ASC
       LIMIT $1`,
      [limit],
    );

    let processed = 0;
    for (const row of items.rows) {
      const success = await this.deleteImage(row.cloudinary_public_id);
      if (success) {
        await this.databaseService.query(
          `UPDATE cloudinary_deletion_queue
           SET status = 'DELETED', updated_at = now()
           WHERE id = $1`,
          [row.id],
        );
        processed++;
      } else {
        const nextAttempt = new Date(Date.now() + Math.pow(2, row.attempts + 1) * 60000);
        await this.databaseService.query(
          `UPDATE cloudinary_deletion_queue
           SET status = 'FAILED', attempts = attempts + 1, next_attempt_at = $1, updated_at = now()
           WHERE id = $2`,
          [nextAttempt, row.id],
        );
      }
    }
    return processed;
  }
}

