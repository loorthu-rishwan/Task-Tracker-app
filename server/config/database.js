import { MongoClient } from 'mongodb';

let client = null;
let db = null;
let connectionPromise = null;

/**
 * Connect to MongoDB using a singleton MongoClient instance.
 * Reuses the existing connection or in-flight connection promise.
 */
export async function connectToDatabase() {
  if (db) {
    return db;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  const uri = process.env.MONGODB_URI;
  const dbName = process.env.DB_NAME;

  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables');
  }

  if (!dbName) {
    throw new Error('DB_NAME is not defined in environment variables');
  }

  connectionPromise = (async () => {
    const newClient = new MongoClient(uri, {
      serverSelectionTimeoutMS: 5000,
    });

    try {
      await newClient.connect();
      const database = newClient.db(dbName);
      // Verify connectivity immediately instead of deferring to the first query.
      await database.command({ ping: 1 });

      // Ensure required collection indexes exist.
      await ensureIndexes(database);

      client = newClient;
      db = database;
      return db;
    } catch (error) {
      await newClient.close().catch(() => {});
      client = null;
      db = null;
      throw error;
    } finally {
      connectionPromise = null;
    }
  })();

  return connectionPromise;
}

export function getDb() {
  if (!db) {
    throw new Error('Database is not initialized. Call connectToDatabase() first.');
  }
  return db;
}

export function getClient() {
  if (!client) {
    throw new Error('MongoDB client is not initialized. Call connectToDatabase() first.');
  }
  return client;
}

/**
 * Actively ping MongoDB so health checks reflect the true live connection state.
 */
export async function pingDatabase() {
  if (!db) {
    return false;
  }

  try {
    await db.command({ ping: 1 }, { timeoutMS: 3000 });
    return true;
  } catch {
    return false;
  }
}

export async function closeDatabase() {
  if (client) {
    const activeClient = client;
    client = null;
    db = null;
    await activeClient.close();
  }
}

async function ensureIndexes(database) {
  await database.collection('users').createIndex(
    { email: 1 },
    { unique: true, name: 'users_email_unique' }
  );

  await database.collection('tasks').createIndex(
    { userId: 1, createdAt: -1 },
    { name: 'tasks_user_created_at_desc' }
  );

  // Prefix covers { userId, status }, { userId, status, priority }, and full filter + dueDate sort.
  await database.collection('tasks').createIndex(
    { userId: 1, status: 1, priority: 1, dueDate: 1 },
    { name: 'tasks_user_filter_sort' }
  );

  // Dedicated indexes for standalone priority and dueDate queries (not covered by the prefix above).
  await database.collection('tasks').createIndex(
    { userId: 1, priority: 1 },
    { name: 'tasks_user_priority' }
  );

  await database.collection('tasks').createIndex(
    { userId: 1, dueDate: 1 },
    { name: 'tasks_user_due_date' }
  );
}
