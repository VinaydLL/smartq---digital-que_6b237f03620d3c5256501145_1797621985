import { Router } from 'express';
import authRoutes from './authRoutes.js';
import hospitalRoutes from './hospitalRoutes.js';
import serviceRoutes from './serviceRoutes.js';
import customerRoutes from './customerRoutes.js';
import adminRoutes from './adminRoutes.js';
import demoRoutes from './demoRoutes.js';
import { env } from '../config/env.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    status: 'healthy',
    app: env.APP_NAME,
    version: env.APP_VERSION,
    problem_statement: env.PROBLEM_STATEMENT,
    team: env.TEAM_NAME,
    stack: 'MERN (MongoDB + Express + React + Node.js)'
  });
});

router.use('/auth', authRoutes);
router.use('/hospitals', hospitalRoutes);
router.use('/services', serviceRoutes);
router.use('/customer', customerRoutes);
router.use('/admin', adminRoutes);
router.use('/demo', demoRoutes);

export default router;

