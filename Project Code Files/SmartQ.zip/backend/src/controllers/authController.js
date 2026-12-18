import { User, Customer } from '../models/index.js';
import { verifyPassword, hashPassword, createAccessToken } from '../middleware/auth.js';
import { ApiError } from '../middleware/errorHandler.js';
import { requireFields } from '../middleware/validate.js';
import { env } from '../config/env.js';

export async function adminLogin(req, res) {
  requireFields(req.body, ['email', 'password']);
  const { email, password } = req.body;

  const user = await User.findOne({ email: String(email).trim().toLowerCase() })
    || await User.findOne({ email: String(email).trim() });
  if (!user || !(await verifyPassword(password, user.hashed_password))) {
    throw new ApiError(401, 'Invalid credentials. Please verify your official email and password.');
  }
  if (!user.is_active) {
    throw new ApiError(403, 'This administrator account has been deactivated.');
  }

  const accessToken = createAccessToken(
    {
      sub: user.email,
      role: user.role,
      hospital_id: user.hospital_id ?? null
    },
    env.ACCESS_TOKEN_EXPIRE_MINUTES
  );

  res.json({
    access_token: accessToken,
    token_type: 'bearer',
    role: user.role,
    email: user.email,
    full_name: user.full_name,
    hospital_id: user.hospital_id ?? null
  });
}

export async function getAuthenticatedUser(req, res) {
  const user = req.user;
  res.json({
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    role: user.role,
    hospital_id: user.hospital_id ?? null,
    is_active: user.is_active,
    created_at: user.created_at
  });
}

export async function customerRegister(req, res) {
  requireFields(req.body, ['full_name', 'email', 'password']);
  const fullName = String(req.body.full_name).trim();
  const email = String(req.body.email).trim().toLowerCase();
  const phone = req.body.phone ? String(req.body.phone).trim() : null;
  const password = String(req.body.password);

  if (password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters long.');
  }

  const existing = await Customer.findOne({ email });
  if (existing) {
    throw new ApiError(400, 'An account with this email already exists. Please sign in.');
  }

  const customer = await Customer.create({
    email,
    full_name: fullName,
    phone,
    hashed_password: await hashPassword(password),
    is_active: true
  });

  const accessToken = createAccessToken(
    {
      sub: customer.email,
      role: 'CUSTOMER',
      customer_id: customer.id
    },
    env.ACCESS_TOKEN_EXPIRE_MINUTES
  );

  res.status(201).json({
    access_token: accessToken,
    token_type: 'bearer',
    role: 'CUSTOMER',
    id: customer.id,
    email: customer.email,
    full_name: customer.full_name,
    phone: customer.phone ?? null
  });
}

export async function customerLogin(req, res) {
  requireFields(req.body, ['email', 'password']);
  const email = String(req.body.email).trim().toLowerCase();
  const password = String(req.body.password);

  const customer = await Customer.findOne({ email });
  if (!customer || !(await verifyPassword(password, customer.hashed_password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }
  if (!customer.is_active) {
    throw new ApiError(403, 'This customer account is inactive.');
  }

  const accessToken = createAccessToken(
    {
      sub: customer.email,
      role: 'CUSTOMER',
      customer_id: customer.id
    },
    env.ACCESS_TOKEN_EXPIRE_MINUTES
  );

  res.json({
    access_token: accessToken,
    token_type: 'bearer',
    role: 'CUSTOMER',
    id: customer.id,
    email: customer.email,
    full_name: customer.full_name,
    phone: customer.phone ?? null
  });
}

export async function getAuthenticatedCustomer(req, res) {
  const c = req.customer;
  res.json({
    id: c.id,
    email: c.email,
    full_name: c.full_name,
    phone: c.phone ?? null,
    role: 'CUSTOMER',
    is_active: c.is_active,
    created_at: c.created_at
  });
}
