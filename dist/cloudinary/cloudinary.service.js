"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var CloudinaryService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.CloudinaryService = void 0;
const common_1 = require("@nestjs/common");
const cloudinary_1 = require("cloudinary");
const database_service_1 = require("../database/database.service");
let CloudinaryService = CloudinaryService_1 = class CloudinaryService {
    databaseService;
    logger = new common_1.Logger(CloudinaryService_1.name);
    isConfigured = false;
    constructor(databaseService) {
        this.databaseService = databaseService;
    }
    onModuleInit() {
        const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
        const apiKey = process.env.CLOUDINARY_API_KEY;
        const apiSecret = process.env.CLOUDINARY_API_SECRET;
        if (cloudName && apiKey && apiSecret) {
            cloudinary_1.v2.config({
                cloud_name: cloudName,
                api_key: apiKey,
                api_secret: apiSecret,
                secure: true,
            });
            this.isConfigured = true;
            this.logger.log('Cloudinary successfully configured');
        }
        else {
            this.logger.warn('Cloudinary credentials not fully configured; CloudinaryService will operate in mock/fallback mode for tests.');
        }
    }
    get isEnabled() {
        return this.isConfigured;
    }
    async uploadImage(fileBuffer, options = {}) {
        const folder = options.folder || 'kannimar/products';
        if (!this.isConfigured) {
            const mockPublicId = `${folder}/${options.publicId || 'mock_' + Date.now()}`;
            const mockUrl = `https://res.cloudinary.com/mock-cloud/image/upload/v1/${mockPublicId}.jpg`;
            return {
                publicId: mockPublicId,
                secureUrl: mockUrl,
            };
        }
        return new Promise((resolve, reject) => {
            const uploadOptions = {
                folder,
                resource_type: 'image',
            };
            if (options.publicId) {
                uploadOptions.public_id = options.publicId;
            }
            const stream = cloudinary_1.v2.uploader.upload_stream(uploadOptions, (error, result) => {
                if (error || !result) {
                    this.logger.error('Cloudinary upload stream failed:', error?.message);
                    return reject(new common_1.InternalServerErrorException('Image upload to Cloudinary failed'));
                }
                resolve({
                    publicId: result.public_id,
                    secureUrl: result.secure_url,
                });
            });
            stream.end(fileBuffer);
        });
    }
    async deleteImage(publicId) {
        if (!publicId)
            return false;
        if (!this.isConfigured) {
            return true;
        }
        try {
            const result = await cloudinary_1.v2.uploader.destroy(publicId, {
                resource_type: 'image',
                invalidate: true,
            });
            return result.result === 'ok' || result.result === 'not found';
        }
        catch (err) {
            this.logger.error(`Failed to delete Cloudinary asset ${publicId}:`, err?.message);
            return false;
        }
    }
    async queueForDeletion(publicId, error) {
        try {
            await this.databaseService.query(`INSERT INTO cloudinary_deletion_queue (cloudinary_public_id, last_error)
         VALUES ($1, $2)`, [publicId, error || 'Failed initial deletion']);
        }
        catch (e) {
            this.logger.error(`Could not queue deletion for ${publicId}:`, e?.message);
        }
    }
    async processDeletionQueue(limit = 10) {
        if (!this.isConfigured)
            return 0;
        const items = await this.databaseService.query(`SELECT id, cloudinary_public_id, attempts
       FROM cloudinary_deletion_queue
       WHERE status IN ('PENDING', 'FAILED') AND next_attempt_at <= now()
       ORDER BY created_at ASC
       LIMIT $1`, [limit]);
        let processed = 0;
        for (const row of items.rows) {
            const success = await this.deleteImage(row.cloudinary_public_id);
            if (success) {
                await this.databaseService.query(`UPDATE cloudinary_deletion_queue
           SET status = 'DELETED', updated_at = now()
           WHERE id = $1`, [row.id]);
                processed++;
            }
            else {
                const nextAttempt = new Date(Date.now() + Math.pow(2, row.attempts + 1) * 60000);
                await this.databaseService.query(`UPDATE cloudinary_deletion_queue
           SET status = 'FAILED', attempts = attempts + 1, next_attempt_at = $1, updated_at = now()
           WHERE id = $2`, [nextAttempt, row.id]);
            }
        }
        return processed;
    }
};
exports.CloudinaryService = CloudinaryService;
exports.CloudinaryService = CloudinaryService = CloudinaryService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService])
], CloudinaryService);
//# sourceMappingURL=cloudinary.service.js.map