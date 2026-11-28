import { Router } from 'express';
import { bookingController } from '../controllers/bookingController.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';

const router = Router();

router.use(requireAuth);

router.get('/', bookingController.list);
router.post('/', bookingController.create);
router.patch('/:id/reschedule', bookingController.reschedule);
router.post('/:id/cancel', bookingController.cancel);

export default router;
