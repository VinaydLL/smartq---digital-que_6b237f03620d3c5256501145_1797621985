import { Router } from 'express';
import {
  simulateCustomerJoin,
  simulateCallNext,
  simulateServeCurrent,
  resetDemoDatabase
} from '../controllers/demoController.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.post('/simulate-join', asyncHandler(simulateCustomerJoin));
router.post('/simulate-call-next', asyncHandler(simulateCallNext));
router.post('/simulate-serve', asyncHandler(simulateServeCurrent));
router.post('/reset', asyncHandler(resetDemoDatabase));

export default router;

