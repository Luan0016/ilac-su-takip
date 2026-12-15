import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { HealthController } from './health.controller.js';
import { MeController } from './me/me.controller.js';
import { PrismaModule } from './prisma/prisma.service.js';
import { SyncModule } from './sync/sync.module.js';

@Module({
  imports: [PrismaModule, AuthModule, SyncModule],
  controllers: [HealthController, MeController],
})
export class AppModule {}
