import { Router } from 'express';
import { tripController } from '../controllers/tripController.ts';
import { itineraryController } from '../controllers/itineraryController.ts';
import { expenseController } from '../controllers/expenseController.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';

const router = Router();

router.use(requireAuth);

router.get('/', tripController.list);
router.post('/', tripController.create);
router.get('/:id', tripController.getById);
router.patch('/:id', tripController.update);
router.delete('/:id', tripController.remove);

router.get('/:tripId/itinerary', itineraryController.list);
router.post('/:tripId/itinerary', itineraryController.create);

router.get('/:tripId/expenses', expenseController.list);
router.post('/:tripId/expenses', expenseController.create);

export default router;
