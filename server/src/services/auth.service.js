import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

export const BCRYPT_COST = 12;
// Compared against when the email is unknown, so both failures take about the same time.
const DUMMY_HASH = bcrypt.hashSync('no-such-user', BCRYPT_COST);

const publicUser = ({ _id, email, name, role, teamId }) => ({
  id: _id,
  email,
  name,
  role,
  teamId,
});

/**
 * Creates a user. The very first account is made admin without a login; after that only an
 * admin may register. Limitation: two simultaneous first requests could both become admin.
 */
export async function register({ password, ...fields }, actor) {
  const isFirst = (await User.estimatedDocumentCount()) === 0;
  if (!isFirst && !actor) throw new AppError(401, 'UNAUTHORIZED', 'Sign in required');
  if (!isFirst && actor.role !== 'admin') {
    throw new AppError(403, 'FORBIDDEN', 'Only an admin can add users');
  }
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  const role = isFirst ? 'admin' : fields.role;
  const user = await User.create({ ...fields, role, passwordHash });
  return publicUser(user);
}

/** Returns a short-lived token. The error never says whether the email exists. */
export async function login({ email, password }) {
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  const matches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !matches) throw new AppError(401, 'UNAUTHORIZED', 'Wrong email or password');

  const token = jwt.sign({ role: user.role }, env.JWT_SECRET, {
    subject: String(user._id),
    expiresIn: env.JWT_EXPIRES_IN,
  });
  return { token, user: publicUser(user) };
}

/** The current user's profile. */
export async function getProfile(userId) {
  const user = await User.findById(userId);
  if (!user) throw new AppError(401, 'UNAUTHORIZED', 'Account no longer exists');
  return publicUser(user);
}
