import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';
import { getDb } from '../config/database.js';
import ApiError from '../utils/ApiError.js';
import { isValidObjectId } from '../utils/objectId.js';

const SALT_ROUNDS = 12;
const USERS_COLLECTION = 'users';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return secret;
}

function getJwtExpiresIn() {
  return process.env.JWT_EXPIRES_IN || '1d';
}

function toPublicUser(userDoc) {
  return {
    id: userDoc._id.toString(),
    name: userDoc.name,
    email: userDoc.email,
  };
}

function normalizeEmail(email) {
  return String(email).trim().toLowerCase();
}

export async function registerUser({ name, email, password }) {
  const users = getDb().collection(USERS_COLLECTION);
  const normalizedEmail = normalizeEmail(email);
  const trimmedName = String(name).trim();

  const existingUser = await users.findOne(
    { email: normalizedEmail },
    { projection: { _id: 1 } }
  );

  if (existingUser) {
    throw new ApiError(409, 'Email is already registered');
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
  const now = new Date();

  const newUser = {
    name: trimmedName,
    email: normalizedEmail,
    password: hashedPassword,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const result = await users.insertOne(newUser);
    return toPublicUser({ _id: result.insertedId, ...newUser });
  } catch (error) {
    // Handle concurrent duplicate registration safely via the unique index.
    if (error?.code === 11000) {
      throw new ApiError(409, 'Email is already registered');
    }
    throw error;
  }
}

export async function loginUser({ email, password }) {
  const users = getDb().collection(USERS_COLLECTION);
  const normalizedEmail = normalizeEmail(email);

  const user = await users.findOne({ email: normalizedEmail });

  // Use the same generic error for unknown email and wrong password.
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isPasswordMatch = await bcrypt.compare(password, user.password);
  if (!isPasswordMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = jwt.sign(
    { sub: user._id.toString() },
    getJwtSecret(),
    { expiresIn: getJwtExpiresIn() }
  );

  return {
    token,
    user: toPublicUser(user),
  };
}

export async function getUserById(userId) {
  if (!isValidObjectId(userId)) {
    throw new ApiError(401, 'Invalid authentication token');
  }

  const users = getDb().collection(USERS_COLLECTION);
  const user = await users.findOne(
    { _id: new ObjectId(userId) },
    { projection: { password: 0 } }
  );

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  return toPublicUser(user);
}
