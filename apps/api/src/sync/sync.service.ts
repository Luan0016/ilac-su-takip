import { Injectable } from '@nestjs/common';
import type {
  MedicationFormKind,
  PullResult,
  PushResult,
  SyncChanges,
} from '@ilac/shared';
import { PrismaService } from '../prisma/prisma.service.js';

const toDate = (iso: string | null) => (iso ? new Date(iso) : null);
const toIso = (d: Date | null) => (d ? d.toISOString() : null);
const DECIDED = new Set(['taken', 'skipped']);

@Injectable()
export class SyncService {
  constructor(private readonly prisma: PrismaService) {}

  /** Upserts the user's changed rows. A row owned by another user (or pointing at their medication) is rejected. */
  async push(userId: string, c: SyncChanges): Promise<PushResult> {
    const rejected: string[] = [];
    let accepted = 0;

    for (const { updatedAt: _, ...row } of c.medications) {
      const existing = await this.prisma.medication.findUnique({
        where: { id: row.id },
        select: { userId: true },
      });
      if (existing && existing.userId !== userId) {
        rejected.push(row.id);
        continue;
      }
      const data = {
        ...row,
        stockSetAt: new Date(row.stockSetAt),
        archivedAt: toDate(row.archivedAt),
        deletedAt: toDate(row.deletedAt),
      };
      await this.prisma.medication.upsert({
        where: { id: row.id },
        create: { ...data, userId },
        update: data,
      });
      accepted++;
    }

    const mine = new Set(
      (
        await this.prisma.medication.findMany({
          where: { userId },
          select: { id: true },
        })
      ).map((m) => m.id),
    );

    for (const { updatedAt: _, ...row } of c.schedules) {
      const existing = await this.prisma.schedule.findUnique({
        where: { id: row.id },
        select: { userId: true },
      });
      if (
        (existing && existing.userId !== userId) ||
        !mine.has(row.medicationId)
      ) {
        rejected.push(row.id);
        continue;
      }
      const data = { ...row, deletedAt: toDate(row.deletedAt) };
      await this.prisma.schedule.upsert({
        where: { id: row.id },
        create: { ...data, userId },
        update: data,
      });
      accepted++;
    }

    for (const { updatedAt: _, ...row } of c.doseLogs) {
      if (!mine.has(row.medicationId)) {
        rejected.push(row.id);
        continue;
      }
      const key = {
        medicationId: row.medicationId,
        scheduledAt: new Date(row.scheduledAt),
      };
      const existing = await this.prisma.doseLog.findUnique({
        where: { medicationId_scheduledAt: key },
      });
      // A user's decision is never replaced by an automatic 'missed'.
      if (
        existing &&
        !existing.deletedAt &&
        DECIDED.has(existing.status) &&
        row.status === 'missed'
      ) {
        accepted++;
        continue;
      }
      const data = {
        status: row.status,
        takenAt: toDate(row.takenAt),
        snoozedUntil: toDate(row.snoozedUntil),
        deletedAt: toDate(row.deletedAt),
      };
      await this.prisma.doseLog.upsert({
        where: { medicationId_scheduledAt: key },
        create: { ...data, ...key, id: row.id, userId },
        update: data,
      });
      accepted++;
    }

    for (const { updatedAt: _, ...row } of c.waterLogs) {
      const existing = await this.prisma.waterLog.findUnique({
        where: { id: row.id },
        select: { userId: true },
      });
      if (existing && existing.userId !== userId) {
        rejected.push(row.id);
        continue;
      }
      const data = {
        amountMl: row.amountMl,
        loggedAt: new Date(row.loggedAt),
        deletedAt: toDate(row.deletedAt),
      };
      await this.prisma.waterLog.upsert({
        where: { id: row.id },
        create: { ...data, id: row.id, userId },
        update: data,
      });
      accepted++;
    }

    if (c.waterSettings) {
      const { updatedAt: _, ...data } = c.waterSettings;
      await this.prisma.waterSettings.upsert({
        where: { userId },
        create: { ...data, userId },
        update: data,
      });
      accepted++;
    }

    return { accepted, rejected };
  }

  /** Rows changed after `since` (server time). shortcut: rows written in the same millisecond as the cursor may be skipped; fine at this scale, use a sequence column if it ever matters. */
  async pull(userId: string, since?: string): Promise<PullResult> {
    const where = {
      userId,
      ...(since ? { updatedAt: { gt: new Date(since) } } : {}),
    };
    const orderBy = { updatedAt: 'asc' as const };
    const [meds, scheds, doses, waters, settings] = await Promise.all([
      this.prisma.medication.findMany({ where, orderBy }),
      this.prisma.schedule.findMany({ where, orderBy }),
      this.prisma.doseLog.findMany({ where, orderBy }),
      this.prisma.waterLog.findMany({ where, orderBy }),
      this.prisma.waterSettings.findFirst({ where }),
    ]);

    const times = [
      ...meds,
      ...scheds,
      ...doses,
      ...waters,
      ...(settings ? [settings] : []),
    ].map((r) => r.updatedAt.getTime());
    const cursor = times.length
      ? new Date(Math.max(...times)).toISOString()
      : (since ?? new Date(0).toISOString());

    return {
      cursor,
      medications: meds.map(({ userId: _, createdAt: __, ...m }) => ({
        ...m,
        form: m.form as MedicationFormKind,
        doseAmount: Number(m.doseAmount),
        stockQuantity: Number(m.stockQuantity),
        stockSetAt: m.stockSetAt.toISOString(),
        archivedAt: toIso(m.archivedAt),
        updatedAt: m.updatedAt.toISOString(),
        deletedAt: toIso(m.deletedAt),
      })),
      schedules: scheds.map(({ userId: _, createdAt: __, ...s }) => ({
        ...s,
        type: s.type as 'daily' | 'weekdays' | 'interval',
        updatedAt: s.updatedAt.toISOString(),
        deletedAt: toIso(s.deletedAt),
      })),
      doseLogs: doses.map((d) => ({
        id: d.id,
        medicationId: d.medicationId,
        scheduledAt: d.scheduledAt.toISOString(),
        status: d.status as PullResult['doseLogs'][number]['status'],
        takenAt: toIso(d.takenAt),
        snoozedUntil: toIso(d.snoozedUntil),
        updatedAt: d.updatedAt.toISOString(),
        deletedAt: toIso(d.deletedAt),
      })),
      waterLogs: waters.map((w) => ({
        id: w.id,
        amountMl: w.amountMl,
        loggedAt: w.loggedAt.toISOString(),
        updatedAt: w.updatedAt.toISOString(),
        deletedAt: toIso(w.deletedAt),
      })),
      waterSettings: settings
        ? {
            dailyGoalMl: settings.dailyGoalMl,
            wakeTime: settings.wakeTime,
            sleepTime: settings.sleepTime,
            intervalMinutes: settings.intervalMinutes,
            cupSizesMl: settings.cupSizesMl,
            enabled: settings.enabled,
            updatedAt: settings.updatedAt.toISOString(),
          }
        : null,
    };
  }
}
