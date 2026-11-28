import { Router } from 'express';
import { itineraryController } from '../controllers/itineraryController.ts';
import { expenseController } from '../controllers/expenseController.ts';
import { reportController } from '../controllers/reportController.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';
import authRoutes from './authRoutes.ts';
import tripRoutes from './tripRoutes.ts';
import bookingRoutes from './bookingRoutes.ts';
import cabSlotRoutes from './cabSlotRoutes.ts';

const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok', service: 'triproute-api' } });
});

apiRouter.use('/auth', authRoutes);
apiRouter.use('/trips', tripRoutes);
apiRouter.use('/bookings', bookingRoutes);
apiRouter.use('/cab-slots', cabSlotRoutes);

apiRouter.patch('/itinerary/:itemId', requireAuth, itineraryController.toggle);
apiRouter.delete('/itinerary/:itemId', requireAuth, itineraryController.remove);

apiRouter.delete('/expenses/:expenseId', requireAuth, expenseController.remove);

apiRouter.get('/reports/summary', requireAuth, reportController.summary);
apiRouter.get('/reports/export.csv', requireAuth, reportController.exportCsv);
apiRouter.get('/audit-logs', requireAuth, reportController.auditLogs);

export default apiRouter;
