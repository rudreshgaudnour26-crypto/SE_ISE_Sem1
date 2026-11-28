import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { auditService } from '../services/auditService.ts';
import { reportService } from '../services/reportService.ts';

export const reportController = {
  summary(req: AuthenticatedRequest, res: Response): void {
    const data = reportService.getDashboardSummary(req.user!);
    res.json({ success: true, data });
  },

  exportCsv(req: AuthenticatedRequest, res: Response): void {
    const csv = reportService.exportTripsCsv(req.user!);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="triproute-trips-report.csv"');
    res.send(csv);
  },

  auditLogs(req: AuthenticatedRequest, res: Response): void {
    const page = Math.max(1, Number(req.query.page || 1) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 12) || 12));
    const result = auditService.list(req.user!, page, limit);
    res.json({ success: true, data: result.data, meta: result.meta });
  },
};
