import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { FileAsset } from './entities/file-asset.entity';
import { StorageModule } from './storage/storage.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService): TypeOrmModuleOptions => {
        const entities = [FileAsset];
        const synchronize = config.get('DB_SYNC', 'true') === 'true';
        const driver = config.get<string>('DB_DRIVER', 'postgres');

        if (driver === 'sqlite') {
          const dir = join(process.cwd(), 'data');
          if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
          return {
            type: 'better-sqlite3',
            database: join(dir, 'dev.sqlite'),
            entities,
            synchronize,
          };
        }

        return {
          type: 'postgres',
          host: config.get<string>('DB_HOST', 'localhost'),
          port: Number(config.get('DB_PORT', 5432)),
          username: config.get<string>('DB_USER', 'app'),
          password: config.get<string>('DB_PASSWORD', 'app'),
          database: config.get<string>('DB_NAME', 'product_configurator'),
          entities,
          synchronize,
        };
      },
      inject: [ConfigService],
    }),
    StorageModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
