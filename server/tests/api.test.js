import 'dotenv/config';
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { ObjectId } from 'mongodb';
import { createApp } from '../app.js';
import {
  connectToDatabase,
  closeDatabase,
  getDb,
} from '../config/database.js';

const TEST_DB_NAME = `task_tracker_test_${Date.now()}`;
const TEST_JWT_SECRET = crypto.randomBytes(32).toString('hex');

let app;
let user1Token;
let user1Id;
let user2Token;
let createdTaskId;

describe('TaskFlow Backend API (Isolated Test DB)', () => {
  before(async () => {
    process.env.DB_NAME = TEST_DB_NAME;
    process.env.JWT_SECRET = TEST_JWT_SECRET;
    process.env.JWT_EXPIRES_IN = '1h';
    process.env.NODE_ENV = 'production';
    process.env.MONGODB_URI =
      process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';

    await connectToDatabase();
    app = createApp();
  });

  after(async () => {
    try {
      await getDb().dropDatabase();
    } finally {
      await closeDatabase();
    }
  });

  describe('Health & Error Handling', () => {
    it('GET / returns API welcome payload', async () => {
      const res = await request(app).get('/');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.headers['x-content-type-options'], 'nosniff');
    });

    it('GET /api/health reports connected MongoDB status', async () => {
      const res = await request(app).get('/api/health');
      assert.equal(res.status, 200);
      assert.deepEqual(res.body, {
        success: true,
        message: 'API is running',
        database: 'connected',
      });
    });

    it('returns 400 for malformed JSON without stack trace in production', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{ broken json');

      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
      assert.equal(res.body.message, 'Invalid JSON payload');
      assert.equal(res.body.stack, undefined);
    });

    it('returns 404 for unknown routes without stack trace in production', async () => {
      const res = await request(app).get('/api/does-not-exist');
      assert.equal(res.status, 404);
      assert.equal(res.body.success, false);
      assert.equal(res.body.stack, undefined);
    });
  });

  describe('MongoDB Indexes', () => {
    it('creates unique users email index and task compound indexes', async () => {
      const db = getDb();
      const userIndexes = await db.collection('users').indexes();
      const taskIndexes = await db.collection('tasks').indexes();

      assert.ok(
        userIndexes.some((idx) => idx.name === 'users_email_unique' && idx.unique),
        'Expected unique email index on users collection'
      );

      const taskIndexNames = new Set(taskIndexes.map((idx) => idx.name));
      assert.ok(taskIndexNames.has('tasks_user_created_at_desc'));
      assert.ok(taskIndexNames.has('tasks_user_filter_sort'));
      assert.ok(taskIndexNames.has('tasks_user_priority'));
      assert.ok(taskIndexNames.has('tasks_user_due_date'));
    });
  });

  describe('Authentication', () => {
    const user1 = {
      name: 'Alice Tester',
      email: 'alice@example.com',
      password: 'Password@123',
    };
    const user2 = {
      name: 'Bob Tester',
      email: 'bob@example.com',
      password: 'Password@123',
    };

    it('registers a user, normalizes email, hashes password, and omits hash', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: '  Alice Tester  ',
        email: '  ALICE@Example.COM  ',
        password: user1.password,
      });

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.user.email, user1.email);
      assert.equal(res.body.user.password, undefined);
      assert.equal(res.body.token, undefined);
      user1Id = res.body.user.id;

      const doc = await getDb().collection('users').findOne({ email: user1.email });
      assert.ok(doc.password.startsWith('$2'));
      assert.notEqual(doc.password, user1.password);
    });

    it('rejects duplicate email registration with 409', async () => {
      const res = await request(app).post('/api/auth/register').send(user1);
      assert.equal(res.status, 409);
      assert.equal(res.body.success, false);
    });

    it('rejects invalid email and short password with 400', async () => {
      const badEmail = await request(app).post('/api/auth/register').send({
        name: 'Bad Email',
        email: 'not-valid',
        password: 'Password@123',
      });
      assert.equal(badEmail.status, 400);

      const shortPw = await request(app).post('/api/auth/register').send({
        name: 'Short Pw',
        email: 'short@example.com',
        password: 'short',
      });
      assert.equal(shortPw.status, 400);
    });

    it('logs in user 1 and user 2 with valid credentials', async () => {
      await request(app).post('/api/auth/register').send(user2);

      const login1 = await request(app).post('/api/auth/login').send({
        email: '  alice@example.com ',
        password: user1.password,
      });
      assert.equal(login1.status, 200);
      assert.ok(login1.body.token);
      assert.equal(login1.body.user.password, undefined);
      user1Token = login1.body.token;

      const login2 = await request(app).post('/api/auth/login').send({
        email: user2.email,
        password: user2.password,
      });
      assert.equal(login2.status, 200);
      user2Token = login2.body.token;
    });

    it('returns identical generic 401 for wrong password and unknown email', async () => {
      const wrongPw = await request(app).post('/api/auth/login').send({
        email: user1.email,
        password: 'WrongPassword!',
      });
      const unknown = await request(app).post('/api/auth/login').send({
        email: 'unknown@example.com',
        password: user1.password,
      });

      assert.equal(wrongPw.status, 401);
      assert.equal(unknown.status, 401);
      assert.equal(wrongPw.body.message, unknown.body.message);
    });

    it('protects /api/auth/me for valid, missing, invalid, and expired tokens', async () => {
      const ok = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${user1Token}`);
      assert.equal(ok.status, 200);
      assert.equal(ok.body.user.email, user1.email);
      assert.equal(ok.body.user.password, undefined);

      const missing = await request(app).get('/api/auth/me');
      assert.equal(missing.status, 401);

      const invalid = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer bad.token.here');
      assert.equal(invalid.status, 401);

      const expired = jwt.sign({ sub: user1Id }, TEST_JWT_SECRET, {
        expiresIn: '-5s',
      });
      const expRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expired}`);
      assert.equal(expRes.status, 401);
      assert.equal(expRes.body.message, 'Authentication token has expired');
    });

    it('returns stateless logout response', async () => {
      const res = await request(app).post('/api/auth/logout');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
    });
  });

  describe('Task CRUD, Authorization & Validation', () => {
    it('blocks unauthenticated access to task endpoints', async () => {
      const list = await request(app).get('/api/tasks');
      const stats = await request(app).get('/api/tasks/stats');
      const create = await request(app).post('/api/tasks').send({ title: 'No auth' });

      assert.equal(list.status, 401);
      assert.equal(stats.status, 401);
      assert.equal(create.status, 401);
    });

    it('returns zeroed stats and empty task list initially', async () => {
      const stats = await request(app)
        .get('/api/tasks/stats')
        .set('Authorization', `Bearer ${user1Token}`);
      assert.equal(stats.status, 200);
      assert.deepEqual(stats.body.stats, {
        total: 0,
        pending: 0,
        inProgress: 0,
        completed: 0,
      });

      const list = await request(app)
        .get('/api/tasks')
        .set('Authorization', `Bearer ${user1Token}`);
      assert.equal(list.status, 200);
      assert.deepEqual(list.body.tasks, []);
      assert.equal(list.body.pagination.totalTasks, 0);
    });

    it('validates omitted title, invalid status/priority/date, and operator injection', async () => {
      const noTitle = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ description: 'Missing title' });
      assert.equal(noTitle.status, 400);
      assert.equal(noTitle.body.errors[0].message, 'Title is required');

      const badStatus = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ title: 'X', status: 'archived' });
      assert.equal(badStatus.status, 400);

      const badPriority = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ title: 'X', priority: 'urgent' });
      assert.equal(badPriority.status, 400);

      const badDate = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ title: 'X', dueDate: '2026-02-31' });
      assert.equal(badDate.status, 400);

      const inject = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ title: { $gt: '' }, description: { $ne: null } });
      assert.equal(inject.status, 400);
    });

    it('creates a task ignoring spoofed userId and _id', async () => {
      const spoofId = new ObjectId().toString();
      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          title: 'Build TaskFlow',
          description: 'MERN assessment',
          status: 'pending',
          priority: 'high',
          dueDate: '2026-12-20',
          userId: new ObjectId().toString(),
          _id: spoofId,
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.task.userId, user1Id);
      assert.notEqual(res.body.task.id, spoofId);
      createdTaskId = res.body.task.id;
    });

    it('supports reading, updating, and rejects cross-user access & invalid IDs', async () => {
      const getOk = await request(app)
        .get(`/api/tasks/${createdTaskId}`)
        .set('Authorization', `Bearer ${user1Token}`);
      assert.equal(getOk.status, 200);
      assert.equal(getOk.body.task.title, 'Build TaskFlow');

      const updOk = await request(app)
        .put(`/api/tasks/${createdTaskId}`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ status: 'in-progress', userId: new ObjectId().toString() });
      assert.equal(updOk.status, 200);
      assert.equal(updOk.body.task.status, 'in-progress');
      assert.equal(updOk.body.task.userId, user1Id);

      const xGet = await request(app)
        .get(`/api/tasks/${createdTaskId}`)
        .set('Authorization', `Bearer ${user2Token}`);
      const xPut = await request(app)
        .put(`/api/tasks/${createdTaskId}`)
        .set('Authorization', `Bearer ${user2Token}`)
        .send({ title: 'Steal' });
      const xDel = await request(app)
        .delete(`/api/tasks/${createdTaskId}`)
        .set('Authorization', `Bearer ${user2Token}`);
      assert.equal(xGet.status, 404);
      assert.equal(xPut.status, 404);
      assert.equal(xDel.status, 404);

      const badId = await request(app)
        .get('/api/tasks/not-an-id')
        .set('Authorization', `Bearer ${user1Token}`);
      assert.equal(badId.status, 400);
    });
  });

  describe('Search, Filters, Sorting, Pagination & Aggregation', () => {
    it('supports search, regex escaping, filters, collation title sort, dueDate null-last sort, pagination, and stats', async () => {
      const seeds = [
        { title: 'apple research', status: 'pending', priority: 'low', dueDate: '2026-12-05' },
        { title: 'Banana [v2] Plan', status: 'completed', priority: 'medium', dueDate: '2026-12-01' },
        { title: 'cherry backlog', status: 'completed', priority: 'high', dueDate: null },
      ];
      for (const s of seeds) {
        const res = await request(app)
          .post('/api/tasks')
          .set('Authorization', `Bearer ${user1Token}`)
          .send(s);
        assert.equal(res.status, 201);
      }

      // Regex-escaped case-insensitive search
      const regexSearch = await request(app)
        .get('/api/tasks?search=' + encodeURIComponent('[v2]'))
        .set('Authorization', `Bearer ${user1Token}`);
      assert.equal(regexSearch.status, 200);
      assert.equal(regexSearch.body.tasks.length, 1);
      assert.equal(regexSearch.body.tasks[0].title, 'Banana [v2] Plan');

      // Case-insensitive title sort via MongoDB collation
      const titleSort = await request(app)
        .get('/api/tasks?sortBy=title&order=asc')
        .set('Authorization', `Bearer ${user1Token}`);
      assert.deepEqual(
        titleSort.body.tasks.map((t) => t.title),
        ['apple research', 'Banana [v2] Plan', 'Build TaskFlow', 'cherry backlog']
      );

      // dueDate ascending with null last
      const dueSort = await request(app)
        .get('/api/tasks?sortBy=dueDate&order=asc')
        .set('Authorization', `Bearer ${user1Token}`);
      assert.deepEqual(
        dueSort.body.tasks.map((t) => (t.dueDate ? t.dueDate.slice(0, 10) : null)),
        ['2026-12-01', '2026-12-05', '2026-12-20', null]
      );

      // Pagination & invalid query bounds
      const page1 = await request(app)
        .get('/api/tasks?page=1&limit=2')
        .set('Authorization', `Bearer ${user1Token}`);
      assert.equal(page1.body.tasks.length, 2);
      assert.equal(page1.body.pagination.totalTasks, 4);
      assert.equal(page1.body.pagination.totalPages, 2);
      assert.equal(page1.body.pagination.hasNextPage, true);

      const overLimit = await request(app)
        .get('/api/tasks?limit=101')
        .set('Authorization', `Bearer ${user1Token}`);
      assert.equal(overLimit.status, 400);

      const badSort = await request(app)
        .get('/api/tasks?sortBy=secretField')
        .set('Authorization', `Bearer ${user1Token}`);
      assert.equal(badSort.status, 400);

      // Aggregation stats reflect exact DB counts and isolate user 2
      const stats1 = await request(app)
        .get('/api/tasks/stats')
        .set('Authorization', `Bearer ${user1Token}`);
      assert.deepEqual(stats1.body.stats, {
        total: 4,
        pending: 1,
        inProgress: 1,
        completed: 2,
      });

      const stats2 = await request(app)
        .get('/api/tasks/stats')
        .set('Authorization', `Bearer ${user2Token}`);
      assert.deepEqual(stats2.body.stats, {
        total: 0,
        pending: 0,
        inProgress: 0,
        completed: 0,
      });
    });

    it('deletes owned task and updates stats immediately', async () => {
      const del = await request(app)
        .delete(`/api/tasks/${createdTaskId}`)
        .set('Authorization', `Bearer ${user1Token}`);
      assert.equal(del.status, 200);

      const stats = await request(app)
        .get('/api/tasks/stats')
        .set('Authorization', `Bearer ${user1Token}`);
      assert.deepEqual(stats.body.stats, {
        total: 3,
        pending: 1,
        inProgress: 0,
        completed: 2,
      });
    });
  });
});
