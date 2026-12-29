import { ObjectId } from 'mongodb';
import { getDb } from '../config/database.js';
import ApiError from '../utils/ApiError.js';
import { isValidObjectId } from '../utils/objectId.js';
import {
  ALLOWED_SORT_FIELDS,
  DEFAULT_PAGE,
  DEFAULT_LIMIT,
  MAX_LIMIT,
} from '../utils/taskConstants.js';

const TASKS_COLLECTION = 'tasks';

function formatTask(doc) {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    title: doc.title,
    description: doc.description,
    status: doc.status,
    priority: doc.priority,
    dueDate: doc.dueDate ? doc.dueDate.toISOString() : null,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function parseDueDate(value) {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  return new Date(value);
}

function ensureValidTaskId(taskId) {
  if (!isValidObjectId(taskId)) {
    throw new ApiError(400, 'Invalid task ID');
  }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function createTask(userId, payload) {
  const tasks = getDb().collection(TASKS_COLLECTION);
  const now = new Date();

  // Explicitly whitelist allowed fields to prevent mass assignment and operator injection.
  const newTask = {
    userId: new ObjectId(userId),
    title: String(payload.title).trim(),
    description:
      payload.description === undefined || payload.description === null
        ? ''
        : String(payload.description).trim(),
    status: payload.status ?? 'pending',
    priority: payload.priority ?? 'medium',
    dueDate: parseDueDate(payload.dueDate),
    createdAt: now,
    updatedAt: now,
  };

  const result = await tasks.insertOne(newTask);
  return formatTask({ _id: result.insertedId, ...newTask });
}

export async function getTasksByUser(userId, query = {}) {
  const tasks = getDb().collection(TASKS_COLLECTION);

  // Build user-scoped match filter from validated query params only.
  const filter = { userId: new ObjectId(userId) };

  const search = typeof query.search === 'string' ? query.search.trim() : '';
  if (search) {
    filter.title = { $regex: escapeRegex(search), $options: 'i' };
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.priority) {
    filter.priority = query.priority;
  }

  const sortBy = ALLOWED_SORT_FIELDS.includes(query.sortBy)
    ? query.sortBy
    : 'createdAt';
  const sortDirection = query.order === 'asc' ? 1 : -1;

  const page = Number(query.page) || DEFAULT_PAGE;
  const limit = Math.min(Number(query.limit) || DEFAULT_LIMIT, MAX_LIMIT);
  const skip = (page - 1) * limit;

  let docs;
  let totalTasks;

  if (sortBy === 'dueDate' || sortBy === 'priority') {
    // Place tasks without dueDate last regardless of sort direction;
    // sort priority by logical rank (low < medium < high) instead of alphabetically.
    const extraFieldsStage =
      sortBy === 'dueDate'
        ? {
            $addFields: {
              _missingDueDate: { $cond: [{ $ne: ['$dueDate', null] }, 0, 1] },
            },
          }
        : {
            $addFields: {
              _priorityRank: {
                $switch: {
                  branches: [
                    { case: { $eq: ['$priority', 'low'] }, then: 1 },
                    { case: { $eq: ['$priority', 'medium'] }, then: 2 },
                    { case: { $eq: ['$priority', 'high'] }, then: 3 },
                  ],
                  default: 0,
                },
              },
            },
          };

    const sortSpec =
      sortBy === 'dueDate'
        ? { _missingDueDate: 1, dueDate: sortDirection, createdAt: -1, _id: -1 }
        : { _priorityRank: sortDirection, createdAt: -1, _id: -1 };

    const [result] = await tasks
      .aggregate([
        { $match: filter },
        {
          $facet: {
            metadata: [{ $count: 'total' }],
            data: [
              extraFieldsStage,
              { $sort: sortSpec },
              { $skip: skip },
              { $limit: limit },
              { $project: { _missingDueDate: 0, _priorityRank: 0 } },
            ],
          },
        },
      ])
      .toArray();

    totalTasks = result?.metadata?.[0]?.total ?? 0;
    docs = result?.data ?? [];
  } else {
    const sortSpec = { [sortBy]: sortDirection, _id: -1 };
    const findCursor = tasks.find(filter).sort(sortSpec);

    if (sortBy === 'title') {
      findCursor.collation({ locale: 'en', strength: 2 });
    }

    [totalTasks, docs] = await Promise.all([
      tasks.countDocuments(filter),
      findCursor.skip(skip).limit(limit).toArray(),
    ]);
  }

  const totalPages = totalTasks === 0 ? 0 : Math.ceil(totalTasks / limit);

  return {
    tasks: docs.map(formatTask),
    pagination: {
      totalTasks,
      currentPage: page,
      totalPages,
      limit,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1 && totalPages > 0,
    },
  };
}

export async function getTaskStatsByUser(userId) {
  const tasks = getDb().collection(TASKS_COLLECTION);

  const buckets = await tasks
    .aggregate([
      { $match: { userId: new ObjectId(userId) } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ])
    .toArray();

  const stats = {
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
  };

  for (const bucket of buckets) {
    if (bucket._id === 'pending') {
      stats.pending = bucket.count;
    } else if (bucket._id === 'in-progress') {
      stats.inProgress = bucket.count;
    } else if (bucket._id === 'completed') {
      stats.completed = bucket.count;
    }
    stats.total += bucket.count;
  }

  return stats;
}

export async function getTaskById(userId, taskId) {
  ensureValidTaskId(taskId);
  const tasks = getDb().collection(TASKS_COLLECTION);

  const doc = await tasks.findOne({
    _id: new ObjectId(taskId),
    userId: new ObjectId(userId),
  });

  if (!doc) {
    throw new ApiError(404, 'Task not found');
  }

  return formatTask(doc);
}

export async function updateTask(userId, taskId, payload) {
  ensureValidTaskId(taskId);

  // Explicitly whitelist updatable fields; never allow changing _id or userId.
  const updates = {};

  if (payload.title !== undefined) {
    updates.title = String(payload.title).trim();
  }
  if (payload.description !== undefined) {
    updates.description =
      payload.description === null ? '' : String(payload.description).trim();
  }
  if (payload.status !== undefined) {
    updates.status = payload.status;
  }
  if (payload.priority !== undefined) {
    updates.priority = payload.priority;
  }
  if (payload.dueDate !== undefined) {
    updates.dueDate = parseDueDate(payload.dueDate);
  }

  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, 'Provide at least one valid field to update');
  }

  updates.updatedAt = new Date();

  const tasks = getDb().collection(TASKS_COLLECTION);
  const updatedDoc = await tasks.findOneAndUpdate(
    {
      _id: new ObjectId(taskId),
      userId: new ObjectId(userId),
    },
    { $set: updates },
    { returnDocument: 'after' }
  );

  if (!updatedDoc) {
    throw new ApiError(404, 'Task not found');
  }

  return formatTask(updatedDoc);
}

export async function deleteTask(userId, taskId) {
  ensureValidTaskId(taskId);
  const tasks = getDb().collection(TASKS_COLLECTION);

  const result = await tasks.deleteOne({
    _id: new ObjectId(taskId),
    userId: new ObjectId(userId),
  });

  if (result.deletedCount === 0) {
    throw new ApiError(404, 'Task not found');
  }
}
