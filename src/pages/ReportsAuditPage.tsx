import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { SkeletonRows } from '../components/SkeletonRows.tsx';
import { apiRequest } from '../services/apiClient.ts';
import { formatINR } from '../utils/currency.ts';
import type { AuditLog, DashboardSummary, PaginationMeta } from '../types/index.ts';

export function ReportsAuditPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sumRes, auditRes] = await Promise.all([
        apiRequest<DashboardSummary>('/reports/summary'),
        apiRequest<AuditLog[]>(`/audit-logs?page=${page}&limit=10`),
      ]);
      setSummary(sumRes.data);
      setLogs(auditRes.data);
      if (auditRes.meta) setMeta(auditRes.meta);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reports');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const handleExportCsv = async () => {
    try {
      const res = await apiRequest<string>('/reports/export.csv');
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'triproute-trips-report.csv';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CSV export failed');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Reports &amp; Audit Trail
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Export sanitized CSV trip summaries and review actor-attributed mutation logs.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Download className="h-4 w-4" />
          <span>Download CSV Report</span>
        </button>
      </div>

      {error ? (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-4 py-3">{error}</p>
      ) : null}

      {summary ? (
        <section className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 bg-white rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div className="p-5">
            <p className="text-xs text-slate-500">Total Trips</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">{summary.tripsCount}</p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-500">Active Bookings</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">{summary.activeBookings}</p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-500">Allocated Budget</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {formatINR(summary.totalBudget)}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-500">Actual Spend</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {formatINR(summary.totalSpent)}
            </p>
          </div>
        </section>
      ) : null}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Actor-Attributed Audit Log</h2>

        {loading ? (
          <SkeletonRows count={5} />
        ) : (
          <div className="border border-slate-200 bg-white rounded-lg overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-medium">Timestamp</th>
                  <th className="py-3 px-4 font-medium">Actor</th>
                  <th className="py-3 px-4 font-medium">Action</th>
                  <th className="py-3 px-4 font-medium">Entity</th>
                  <th className="py-3 px-4 font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 px-4 text-center text-slate-500">
                      No audit events recorded yet.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {log.createdAt.replace('T', ' ').slice(0, 19)}
                      </td>
                      <td className="py-3 px-4 text-slate-800 font-medium">{log.actorEmail}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700">{log.action}</td>
                      <td className="py-3 px-4 text-slate-600">{log.entity}</td>
                      <td className="py-3 px-4 text-slate-700">{log.summary}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-slate-600">
          <span className="tabular-nums">
            Page {meta.page} of {meta.totalPages} ({meta.total} events)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 border border-slate-300 bg-white rounded-md disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
              className="px-3 py-1.5 border border-slate-300 bg-white rounded-md disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
