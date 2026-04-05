import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { extname } from 'path';
import { FileAsset } from '../entities/file-asset.entity';

@Injectable()
export class StorageService {
  constructor(
    private readonly config: ConfigService,
    @InjectRepository(FileAsset)
    private readonly fileRepo: Repository<FileAsset>,
  ) {}

  private createS3Client(): S3Client {
    return new S3Client({
      region: this.config.getOrThrow<string>('AWS_REGION'),
      credentials: {
        accessKeyId: this.config.getOrThrow<string>('AWS_ACCESS_KEY_ID'),
        secretAccessKey: this.config.getOrThrow<string>('AWS_SECRET_ACCESS_KEY'),
      },
    });
  }

  async uploadFile(file: Express.Multer.File): Promise<FileAsset> {
    const ext = extname(file.originalname) || '';
    const key = `uploads/${randomUUID()}${ext}`;
    const bucket = this.config.getOrThrow<string>('S3_BUCKET');
    const s3 = this.createS3Client();

    try {
      await s3.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype || undefined,
        }),
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'S3 upload failed';
      throw new InternalServerErrorException(message);
    }

    return this.fileRepo.save(
      this.fileRepo.create({
        bucket,
        key,
        originalName: file.originalname,
        mimeType: file.mimetype || null,
      }),
    );
  }

  listFiles(): Promise<FileAsset[]> {
    return this.fileRepo.find({ order: { createdAt: 'DESC' } });
  }
}
