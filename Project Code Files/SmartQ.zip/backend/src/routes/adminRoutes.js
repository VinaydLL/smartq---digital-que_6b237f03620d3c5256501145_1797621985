import { Router } from 'express';
import {
  getAdminDashboardStats,
  getAllAdminQueues,
  getQueueDetail,
  callNextCustomer,
  markCustomerServed,
  markCustomerSkipped,
  recallCustomer,
  pauseQueue,
  resumeQueue,
  listCounters,
  createCounter,
  updateCounter,
  listStaffMembers,
  createStaffMember,
  updateStaffMember,
  getAnalytics,
  getAuditLogs
} from '../controllers/adminController.js';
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

const ALL_STAFF_ROLES = [
  UserRole.SUPER_ADMIN,
  UserRole.HOSPITAL_ADMIN,
  UserRole.QUEUE_STAFF
];
const ADMIN_ROLES = [UserRole.SUPER_ADMIN, UserRole.HOSPITAL_ADMIN];

// Dashboard & Queues
router.get('/dashboard', ...requireRoles(ALL_STAFF_ROLES), asyncHandler(getAdminDashboardStats));
router.get('/queues', ...requireRoles(ALL_STAFF_ROLES), asyncHandler(getAllAdminQueues));
router.get('/queues/:queue_id', ...requireRoles(ALL_STAFF_ROLES), asyncHandler(getQueueDetail));
router.post('/queues/:queue_id/call-next', ...requireRoles(ALL_STAFF_ROLES), asyncHandler(callNextCustomer));
router.post('/queue-entries/:entry_id/serve', ...requireRoles(ALL_STAFF_ROLES), asyncHandler(markCustomerServed));
router.post('/queue-entries/:entry_id/skip', ...requireRoles(ALL_STAFF_ROLES), asyncHandler(markCustomerSkipped));
router.post('/queue-entries/:entry_id/recall', ...requireRoles(ALL_STAFF_ROLES), asyncHandler(recallCustomer));
router.post('/queues/:queue_id/pause', ...requireRoles(ADMIN_ROLES), asyncHandler(pauseQueue));
router.post('/queues/:queue_id/resume', ...requireRoles(ADMIN_ROLES), asyncHandler(resumeQueue));

// Counters
router.get('/counters', ...requireRoles(ALL_STAFF_ROLES), asyncHandler(listCounters));
router.post('/counters', ...requireRoles(ADMIN_ROLES), asyncHandler(createCounter));
router.put('/counters/:counter_id', ...requireRoles(ADMIN_ROLES), asyncHandler(updateCounter));

// Services (aliases for AdminServices.tsx)
router.get('/services', ...requireRoles(ALL_STAFF_ROLES), asyncHandler(listServices));
router.post('/services', ...requireRoles(ADMIN_ROLES), asyncHandler(createService));
router.put('/services/:service_id', ...requireRoles(ADMIN_ROLES), asyncHandler(updateService));
router.delete('/services/:service_id', ...requireRoles(ADMIN_ROLES), asyncHandler(deleteService));

// Staff
router.get('/staff', ...requireRoles(ADMIN_ROLES), asyncHandler(listStaffMembers));
router.post('/staff', ...requireRoles(ADMIN_ROLES), asyncHandler(createStaffMember));
router.put('/staff/:user_id', ...requireRoles(ADMIN_ROLES), asyncHandler(updateStaffMember));

// Analytics & Audit Logs
router.get('/analytics', ...requireRoles(ADMIN_ROLES), asyncHandler(getAnalytics));
router.get('/audit-logs', ...requireRoles(ADMIN_ROLES), asyncHandler(getAuditLogs));

export default router;

