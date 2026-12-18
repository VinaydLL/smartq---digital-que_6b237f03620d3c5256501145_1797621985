import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User, Customer } from '../models/index.js';
import { ApiError } from './errorHandler.js';

export async function verifyPassword(plainPassword, hashedPassword) {
  try {
    return await bcrypt.compare(plainPassword, hashedPassword);
  } catch {
    return false;
  }
}

export async function hashPassword(password) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export function createAccessToken(payload, expiresMinutes = env.ACCESS_TOKEN_EXPIRE_MINUTES) {
  return jwt.sign(payload, env.SECRET_KEY, {
    algorithm: 'HS256',
    expiresIn: expiresMinutes * 60
  });
}

export function decodeAccessToken(token) {
  try {
    return jwt.verify(token, env.SECRET_KEY, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
}

export async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    if (!token) {
      throw new ApiError(401, 'Could not validate credentials');
    }

    const payload = decodeAccessToken(token);
    if (!payload || !payload.sub) {
      throw new ApiError(401, 'Could not validate credentials');
    }

    const user = await User.findOne({ email: payload.sub });
    if (!user || !user.is_active) {
      throw new ApiError(401, 'User inactive or not found');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRoles(allowedRoles) {
  return [
    authenticate,
    (req, _res, next) => {
      if (!req.user || !allowedRoles.includes(req.user.role)) {
        return next(new ApiError(403, `Access denied: Requires one of roles [${allowedRoles.join(', ')}]`));
      }
      return next();
    }
  ];
}

export async function authenticateCustomer(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    if (!token) {
      throw new ApiError(401, 'Could not validate customer credentials');
    }

    const payload = decodeAccessToken(token);
    if (!payload || !payload.sub || payload.role !== 'CUSTOMER') {
      throw new ApiError(401, 'Could not validate customer credentials');
    }

    const customer = await Customer.findOne({ email: payload.sub });
    if (!customer || !customer.is_active) {
      throw new ApiError(401, 'Customer account inactive or not found');
    }

    req.customer = customer;
    next();
  } catch (err) {
    next(err);
  }
}

