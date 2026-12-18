import { Router } from 'express';
import { listHospitals, createHospital } from '../controllers/hospitalController.js';
import { requireRoles } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { UserRole } from '../models/index.js';

const router = Router();

router.get('/', asyncHandler(listHospitals));
router.post('/', ...requireRoles([UserRole.SUPER_ADMIN]), asyncHandler(createHospital));

export default router;

