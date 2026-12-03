import React, { useCallback, useEffect, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { EmptyState, LoadingBlock } from '@/components/ui/Feedback';
import { Input, Label, Select } from '@/components/ui/FormControls';
import { api } from '@/lib/api';
import type { ApiResponse, ReportSummaryRowDto } from '@/types/api';

const REPORT_TYPES = [
  { value: 'DAILY', label: 'Daily Complaint Report' },
  { value: 'WEEKLY', label: 'Weekly Complaint Report' },
  { value: 'MONTHLY', label: 'Monthly Complaint Report' },
  { value: 'PRODUCT_WISE', label: 'Product-wise Report' },
  { value: 'TECHNICIAN_WISE', label: 'Technician-wise Report' },
  { value: 'WARRANTY_SERVICE', label: 'Warranty Service Report' },
  { value: 'RESOLUTION', label: 'Complaint Resolution Report' },
];

export const AdminReportsPage: React.FC = () => {
  const [reportType, setReportType] = useState('MONTHLY');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [rows, setRows] = useState<ReportSummaryRowDto[]>([]);
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ type: reportType });
      if (fromDate) params.set('fromDate', fromDate);
      if (toDate) params.set('toDate', toDate);
      const res = await api.get<ApiResponse<ReportSummaryRowDto[]>>(`/api/admin/reports?${params}`);
      setRows(res.data.data || []);
    } finally {
      setLoading(false);
    }
  }, [reportType, fromDate, toDate]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const downloadFile = async (format: 'csv' | 'xlsx') => {
    const params = new URLSearchParams({ type: reportType, format });
    if (fromDate) params.set('fromDate', fromDate);
    if (toDate) params.set('toDate', toDate);

    const res = await api.get<Blob>(`/api/admin/reports/export?${params}`, { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mr-perfect-care-${reportType.toLowerCase()}-report.${format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Reports & Exports</h1>
          <p className="text-sm text-slate-600 mt-1">Generate operational summaries and download CSV or Excel spreadsheets.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => void downloadFile('csv')}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
          <Button variant="accent" onClick={() => void downloadFile('xlsx')}>
            <FileSpreadsheet className="h-4 w-4" /> Export Excel (.xlsx)
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label>Report Type</Label>
              <Select value={reportType} onChange={(e) => setReportType(e.target.value)}>
                {REPORT_TYPES.map((rt) => <option key={rt.value} value={rt.value}>{rt.label}</option>)}
              </Select>
            </div>
            <div>
              <Label>From Date</Label>
              <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>
            <div>
              <Label>To Date</Label>
              <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <LoadingBlock label="Generating report..." />
          ) : rows.length === 0 ? (
            <EmptyState title="No data in selected date range" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-slate-500 border-b">
                  <tr>
                    <th className="py-3 pr-4">Group / Period</th>
                    <th className="py-3 pr-4">Total</th>
                    <th className="py-3 pr-4">Open</th>
                    <th className="py-3 pr-4">Resolved</th>
                    <th className="py-3">Closed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r) => (
                    <tr key={r.groupKey} className="hover:bg-slate-50">
                      <td className="py-3 pr-4 font-semibold text-slate-900">{r.groupKey}</td>
                      <td className="py-3 pr-4 font-bold">{r.totalTickets}</td>
                      <td className="py-3 pr-4 text-amber-700">{r.openTickets}</td>
                      <td className="py-3 pr-4 text-emerald-700">{r.resolvedTickets}</td>
                      <td className="py-3 text-slate-700">{r.closedTickets}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
