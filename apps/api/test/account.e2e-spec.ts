import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { doseLogId } from '@ilac/shared';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createTestApp } from './test-app.js';

describe('stats, account deletion and export', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const http = () => request(app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  const newUserWithData = async () => {
    const email = `a-${randomUUID()}@example.com`;
    const { body } = await http()
      .post('/auth/register')
      .send({ email, password: 'correct-horse', consent: true })
      .expect(201);
    const token = body.accessToken as string;
    const now = new Date().toISOString();
    const medId = randomUUID();
    const takenAt = '2026-12-14T05:00:00.000Z'; // 14 Ara 08:00 İstanbul
    await http()
      .post('/sync/push')
      .set(auth(token))
      .send({
        medications: [
          {
            id: medId,
            name: 'Parol',
            form: 'tablet',
            doseAmount: 1,
            doseUnit: 'adet',
            strength: null,
            color: '#1F6FEB',
            notes: null,
            startDate: '2026-12-14',
            endDate: null,
            stockQuantity: 20,
            stockSetAt: now,
            refillThresholdDays: 7,
            archivedAt: null,
            updatedAt: now,
            deletedAt: null,
          },
        ],
        schedules: [
          {
            id: randomUUID(),
            medicationId: medId,
            type: 'daily',
            times: ['08:00', '20:00'],
            weekdays: [],
            intervalHours: null,
            anchorTime: null,
            updatedAt: now,
            deletedAt: null,
          },
        ],
        doseLogs: [
          {
            id: doseLogId(medId, takenAt),
            medicationId: medId,
            scheduledAt: takenAt,
            status: 'taken',
            takenAt,
            snoozedUntil: null,
            updatedAt: now,
            deletedAt: null,
          },
        ],
        waterLogs: [
          {
            id: randomUUID(),
            amountMl: 250,
            loggedAt: now,
            updatedAt: now,
            deletedAt: null,
          },
        ],
      })
      .expect(200);
    return { token, email, medId, userId: body.user.id as string };
  };

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  afterAll(async () => {
    await app.close();
  });

  it('adherence_over_two_days_with_per_medication_breakdown', async () => {
    const { token, medId } = await newUserWithData();
    const { body } = await http()
      .get('/stats/adherence')
      .query({
        from: '2026-12-13T21:00:00.000Z',
        to: '2026-12-15T21:00:00.000Z',
      })
      .set(auth(token))
      .expect(200);
    expect(body).toMatchObject({ planned: 4, taken: 1, percent: 25 });
    expect(body.medications).toEqual([
      { medicationId: medId, name: 'Parol', planned: 4, taken: 1, percent: 25 },
    ]);
  });

  it('adherence_rejects_bad_range', async () => {
    const { token } = await newUserWithData();
    await http()
      .get('/stats/adherence')
      .query({ from: 'yesterday' })
      .set(auth(token))
      .expect(400);
  });

  it('export_contains_only_own_rows', async () => {
    const a = await newUserWithData();
    await newUserWithData();
    const { body } = await http()
      .get('/me/export')
      .set(auth(a.token))
      .expect(200);
    expect(body.medications.map((m: { id: string }) => m.id)).toEqual([
      a.medId,
    ]);
    expect(body.doseLogs).toHaveLength(1);
    expect(body.waterLogs).toHaveLength(1);
  });

  it('delete_removes_user_and_all_rows', async () => {
    const { token, email, userId } = await newUserWithData();
    await http().delete('/me').set(auth(token)).expect(204);
    expect(await prisma.user.findUnique({ where: { id: userId } })).toBeNull();
    expect(await prisma.medication.count({ where: { userId } })).toBe(0);
    expect(await prisma.doseLog.count({ where: { userId } })).toBe(0);
    expect(await prisma.refreshToken.count({ where: { userId } })).toBe(0);
    await http().get('/me').set(auth(token)).expect(401);
    await http()
      .post('/auth/login')
      .send({ email, password: 'correct-horse' })
      .expect(401);
  });
});
