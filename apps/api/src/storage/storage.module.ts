import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FileAsset } from '../entities/file-asset.entity';
import { StorageController } from './storage.controller';
import { StorageService } from './storage.service';

@Module({
  imports: [TypeOrmModule.forFeature([FileAsset])],
  controllers: [StorageController],
  providers: [StorageService],
})
export class StorageModule {}
