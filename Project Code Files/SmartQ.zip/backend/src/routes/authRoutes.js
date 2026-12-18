import { Router } from 'express';
import {
  adminLogin,
  getAuthenticatedUser,
  customerRegister,
  customerLogin,
  getAuthenticatedCustomer
} from '../controllers/authController.js';
import { authenticate, authenticateCustomer } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.post('/admin/login', asyncHandler(adminLogin));
router.get('/me', authenticate, asyncHandler(getAuthenticatedUser));

router.post('/customer/register', asyncHandler(customerRegister));
router.post('/customer/login', asyncHandler(customerLogin));
router.get('/customer/me', authenticateCustomer, asyncHandler(getAuthenticatedCustomer));

export default router;
