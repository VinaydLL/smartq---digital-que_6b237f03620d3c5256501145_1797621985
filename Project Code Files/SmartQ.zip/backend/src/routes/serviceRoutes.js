import { Router } from 'express';
import {
  listServices,
  createService,
  updateService,
  deleteService
} from '../controllers/serviceController.js';
import { requireRoles } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { UserRole } from '../models/index.js';

const router = Router();

router.get('/', asyncHandler(listServices));
router.post(
  '/',
  ...requireRoles([UserRole.SUPER_ADMIN, UserRole.HOSPITAL_ADMIN]),
  asyncHandler(createService)
);
router.put(
  '/:service_id',
  ...requireRoles([UserRole.SUPER_ADMIN, UserRole.HOSPITAL_ADMIN]),
  asyncHandler(updateService)
);
router.delete(
  '/:service_id',
  ...requireRoles([UserRole.SUPER_ADMIN, UserRole.HOSPITAL_ADMIN]),
  asyncHandler(deleteService)
);

export default router;

