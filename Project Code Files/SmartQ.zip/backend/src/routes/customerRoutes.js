import { Router } from 'express';
import {
  customerJoinQueue,
  getCustomerTokenDetails,
  leaveQueue,
  getCustomerTokenHistory
} from '../controllers/customerController.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.post('/queue/join', asyncHandler(customerJoinQueue));
router.get('/token/:token_number', asyncHandler(getCustomerTokenDetails));
router.get('/token/:token_number/status', asyncHandler(getCustomerTokenDetails));
router.post('/token/:token_number/leave', asyncHandler(leaveQueue));
router.get('/history', asyncHandler(getCustomerTokenHistory));

export default router;

