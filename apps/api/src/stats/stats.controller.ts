import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { adherence } from '@ilac/shared';
import { z } from 'zod';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtGuard, type AuthUser } from '../auth/jwt.guard.js';
import { SyncService } from '../sync/sync.service.js';

const rangeSchema = z
  .object({ from: z.iso.datetime(), to: z.iso.datetime() })
  .refine((r) => r.from < r.to, { message: 'from must be before to' });

@ApiTags('stats')
@ApiBearerAuth()
@UseGuards(JwtGuard)
@Controller('stats')
export class StatsController {
  constructor(private readonly sync: SyncService) {}

  /** shortcut: dose times are computed in the server's TZ (deploy sets TZ=Europe/Istanbul); per-user time zones come later. */
  @Get('adherence')
  @ApiQuery({ name: 'from', description: 'ISO time, inclusive' })
  @ApiQuery({ name: 'to', description: 'ISO time, exclusive' })
  async adherence(
    @CurrentUser() user: AuthUser,
    @Query({ schema: rangeSchema }) q: z.output<typeof rangeSchema>,
  ) {
    const data = await this.sync.pull(user.id);
    const meds = data.medications.filter((m) => !m.deletedAt);
    const schedules = data.schedules.filter((s) => !s.deletedAt);
    const logs = data.doseLogs.filter((l) => !l.deletedAt);
    const from = new Date(q.from);
    const to = new Date(q.to);
    return {
      ...adherence(meds, schedules, logs, from, to),
      medications: meds.map((m) => ({
        medicationId: m.id,
        name: m.name,
        ...adherence([m], schedules, logs, from, to),
      })),
    };
  }
}
