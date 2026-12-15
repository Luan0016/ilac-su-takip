import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { doseLogId } from '@ilac/shared';
import { createTestApp } from './test-app.js';

describe('sync', () => {
  let app: INestApplication<App>;
  const http = () => request(app.getHttpServer());

  const newUser = async () => {
    const res = await http()
      .post('/auth/register')
      .send({
        email: `s-${randomUUID()}@example.com`,
        password: 'correct-horse',
        consent: true,
      })
      .expect(201);
    return res.body.accessToken as string;
  };
  const push = (token: string, body: object) =>
    http()
      .post('/sync/push')
      .set('Authorization', `Bearer ${token}`)
      .send(body);
  const pull = (token: string, since = '') =>
    http()
      .get('/sync/pull')
      .query(since ? { since } : {})
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

  const now = () => new Date().toISOString();
  const medRow = (over: object = {}) => ({
    id: randomUUID(),
    name: 'Parol',
    form: 'tablet',
    doseAmount: 1,
    doseUnit: 'adet',
    strength: null,
    color: '#1F6FEB',
    notes: null,
    startDate: '2026-12-01',
    endDate: null,
    stockQuantity: 20,
    stockSetAt: now(),
    refillThresholdDays: 7,
    archivedAt: null,
    updatedAt: now(),
    deletedAt: null,
    ...over,
  });
  const doseRow = (
    medicationId: string,
    scheduledAt: string,
    status: string,
  ) => ({
    id: doseLogId(medicationId, scheduledAt),
    medicationId,
    scheduledAt,
    status,
    takenAt: status === 'taken' ? scheduledAt : null,
    snoozedUntil: null,
    updatedAt: now(),
    deletedAt: null,
  });

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => {
    await app.close();
  });

  it('requires_auth', async () => {
    await http().post('/sync/push').send({}).expect(401);
    await http().get('/sync/pull').expect(401);
  });

  it('push_then_pull_roundtrip_all_tables', async () => {
    const token = await newUser();
    const med = medRow({ doseAmount: 2.5, stockQuantity: 100 });
    const schedule = {
      id: randomUUID(),
      medicationId: med.id,
      type: 'daily',
      times: ['08:00', '20:00'],
      weekdays: [],
      intervalHours: null,
      anchorTime: null,
      updatedAt: now(),
      deletedAt: null,
    };
    const dose = doseRow(med.id, '2026-12-15T05:00:00.000Z', 'taken');
    const water = {
      id: randomUUID(),
      amountMl: 300,
      loggedAt: now(),
      updatedAt: now(),
      deletedAt: null,
    };
    const settings = {
      dailyGoalMl: 2500,
      wakeTime: '07:00',
      sleepTime: '23:00',
      intervalMinutes: 60,
      cupSizesMl: [200, 400],
      enabled: true,
      updatedAt: now(),
    };

    const pushed = await push(token, {
      medications: [med],
      schedules: [schedule],
      doseLogs: [dose],
      waterLogs: [water],
      waterSettings: settings,
    }).expect(200);
    expect(pushed.body).toEqual({ accepted: 5, rejected: [] });

    const { body } = await pull(token);
    expect(body.medications).toHaveLength(1);
    expect(body.medications[0]).toMatchObject({
      id: med.id,
      doseAmount: 2.5,
      stockQuantity: 100,
      name: 'Parol',
    });
    expect(body.schedules[0]).toMatchObject({
      id: schedule.id,
      times: ['08:00', '20:00'],
    });
    expect(body.doseLogs[0]).toMatchObject({
      id: dose.id,
      status: 'taken',
      scheduledAt: dose.scheduledAt,
    });
    expect(body.waterLogs[0]).toMatchObject({ id: water.id, amountMl: 300 });
    expect(body.waterSettings).toMatchObject({
      dailyGoalMl: 2500,
      cupSizesMl: [200, 400],
    });
    expect(typeof body.cursor).toBe('string');
  });

  it('push_is_idempotent', async () => {
    const token = await newUser();
    const med = medRow();
    await push(token, { medications: [med] }).expect(200);
    await push(token, { medications: [med] }).expect(200);
    expect((await pull(token)).body.medications).toHaveLength(1);
  });

  it('pull_since_cursor_returns_only_newer', async () => {
    const token = await newUser();
    await push(token, { medications: [medRow({ name: 'A' })] }).expect(200);
    const first = await pull(token);
    await new Promise((r) => setTimeout(r, 20));
    await push(token, { medications: [medRow({ name: 'B' })] }).expect(200);
    const second = await pull(token, first.body.cursor);
    expect(
      second.body.medications.map((m: { name: string }) => m.name),
    ).toEqual(['B']);
  });

  it('same_dose_from_two_devices_merges', async () => {
    const token = await newUser();
    const med = medRow();
    await push(token, { medications: [med] }).expect(200);
    const at = '2026-12-15T05:00:00.000Z';
    await push(token, { doseLogs: [doseRow(med.id, at, 'taken')] }).expect(200);
    await push(token, { doseLogs: [doseRow(med.id, at, 'taken')] }).expect(200);
    expect((await pull(token)).body.doseLogs).toHaveLength(1);
  });

  it('missed_never_overwrites_taken', async () => {
    const token = await newUser();
    const med = medRow();
    const at = '2026-12-15T05:00:00.000Z';
    await push(token, {
      medications: [med],
      doseLogs: [doseRow(med.id, at, 'taken')],
    }).expect(200);
    await push(token, { doseLogs: [doseRow(med.id, at, 'missed')] }).expect(
      200,
    );
    expect((await pull(token)).body.doseLogs[0].status).toBe('taken');
  });

  it('tombstone_propagates', async () => {
    const token = await newUser();
    const med = medRow();
    const at = '2026-12-15T05:00:00.000Z';
    await push(token, {
      medications: [med],
      doseLogs: [doseRow(med.id, at, 'taken')],
    }).expect(200);
    await push(token, {
      doseLogs: [{ ...doseRow(med.id, at, 'taken'), deletedAt: now() }],
    }).expect(200);
    expect((await pull(token)).body.doseLogs[0].deletedAt).not.toBeNull();
  });

  it('cannot_overwrite_other_users_row', async () => {
    const alice = await newUser();
    const bob = await newUser();
    const med = medRow({ name: 'Bob ilacı' });
    await push(bob, { medications: [med] }).expect(200);

    const res = await push(alice, {
      medications: [{ ...med, name: 'Ele geçirildi' }],
    }).expect(200);
    expect(res.body.rejected).toEqual([med.id]);
    expect((await pull(bob)).body.medications[0].name).toBe('Bob ilacı');
    expect((await pull(alice)).body.medications).toHaveLength(0);

    // A dose for someone else's medication is rejected too.
    const dose = await push(alice, {
      doseLogs: [doseRow(med.id, '2026-12-15T05:00:00.000Z', 'taken')],
    }).expect(200);
    expect(dose.body.rejected).toHaveLength(1);
  });

  it('rejects_invalid_body', async () => {
    const token = await newUser();
    await push(token, { medications: [{ id: 'not-a-uuid' }] }).expect(400);
  });
});
