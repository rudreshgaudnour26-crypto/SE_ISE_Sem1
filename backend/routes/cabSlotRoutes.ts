import { Router } from 'express';
import { cabSlotController } from '../controllers/cabSlotController.ts';
import { requireAuth, requireRole } from '../middleware/authMiddleware.ts';

const router = Router();

router.use(requireAuth);

router.get('/', cabSlotController.list);
router.post('/', requireRole('admin', 'coordinator'), cabSlotController.create);

export default router;
