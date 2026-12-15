import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiQuery, ApiTags } from '@nestjs/swagger';
import { syncChangesSchema, type SyncChanges } from '@ilac/shared';
import { z } from 'zod';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtGuard, type AuthUser } from '../auth/jwt.guard.js';
import { SyncService } from './sync.service.js';

const sinceSchema = z.iso.datetime().optional();

@ApiTags('sync')
@ApiBearerAuth()
@UseGuards(JwtGuard)
@Controller('sync')
export class SyncController {
  constructor(private readonly sync: SyncService) {}

  @Post('push')
  @HttpCode(200)
  @ApiBody({
    schema: z.toJSONSchema(syncChangesSchema, { io: 'input' }) as Record<
      string,
      unknown
    >,
  })
  push(
    @CurrentUser() user: AuthUser,
    @Body({ schema: syncChangesSchema }) body: SyncChanges,
  ) {
    return this.sync.push(user.id, body);
  }

  @Get('pull')
  @ApiQuery({
    name: 'since',
    required: false,
    description: 'ISO time from the previous pull cursor',
  })
  pull(
    @CurrentUser() user: AuthUser,
    @Query('since', { schema: sinceSchema }) since?: string,
  ) {
    return this.sync.pull(user.id, since);
  }
}
