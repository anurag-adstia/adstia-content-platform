import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { loggerModule } from './config/logger';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { RedisModule } from './redis/redis.module';

/** HTTP app. AI, workflow and integration modules are added in later phases. */
@Module({
  imports: [ConfigModule, loggerModule('api'), DatabaseModule, RedisModule, HealthModule],
})
export class AppModule {}
