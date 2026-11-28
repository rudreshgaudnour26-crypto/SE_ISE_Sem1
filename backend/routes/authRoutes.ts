import { Router } from 'express';
import { authController } from '../controllers/authController.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';

const router = Router();

router.get('/bootstrap-status', authController.bootstrapStatus);
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/bootstrap-admin', authController.bootstrapAdmin);
router.post('/demo-session', authController.demoSession);
router.get('/me', requireAuth, authController.me);
router.patch('/profile', requireAuth, authController.updateProfile);
router.post('/avatar', requireAuth, authController.uploadAvatar);
router.delete('/avatar', requireAuth, authController.removeAvatar);

export default router;
