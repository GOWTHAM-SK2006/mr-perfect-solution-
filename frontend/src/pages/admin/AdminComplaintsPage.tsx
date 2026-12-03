import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { EmptyState, LoadingBlock } from '@/components/ui/Feedback';
import { Input, Select } from '@/components/ui/FormControls';
import { PriorityBadge, StatusBadge } from '@/components/StatusBadge';
import { useWebSocket } from '@/context/WebSocketContext';
import { api } from '@/lib/api';
import { ALL_COMPLAINT_STATUSES, formatDate, humanizeEnum } from '@/lib/utils';
import type { ApiResponse, ComplaintSummary, PagedResponse, Product } from '@/types/api';

export const AdminComplaintsPage: React.FC = () => {
  const { lastEventTimestamp } = useWebSocket();
  const [items, setItems] = useState<ComplaintSummary[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [productId, setProductId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  useEffect(() => {
    api.get<ApiResponse<Product[]>>('/api/admin/products').then((res) => setProducts(res.data.data || []));
  }, []);

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), size: '15' });
      if (query.trim()) params.set('query', query.trim());
      if (status) params.set('status', status);
      if (priority) params.set('priority', priority);
      if (productId) params.set('productId', productId);
      if (fromDate) params.set('fromDate', fromDate);
      if (toDate) params.set('toDate', toDate);

      const res = await api.get<ApiResponse<PagedResponse<ComplaintSummary>>>(`/api/admin/complaints?${params}`);
      setItems(res.data.data.items);
      setTotalPages(res.data.data.totalPages);
    } finally {
      setLoading(false);
    }
  }, [page, query, status, priority, productId, fromDate, toDate]);

  useEffect(() => {
    void fetchComplaints();
  }, [fetchComplaints, lastEventTimestamp]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Complaint Management</h1>
          <p className="text-sm text-slate-600 mt-1">Search, filter, assign technicians, and manage all tickets.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void fetchComplaints()}>
          <RefreshCw className="h-4 w-4" /> Refresh
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="lg:col-span-2 relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
              <Input
                className="pl-9"
                placeholder="Ticket ID, Customer Name, Mobile..."
                value={query}
                onChange={(e) => { setPage(0); setQuery(e.target.value); }}
              />
            </div>

            <Select value={status} onChange={(e) => { setPage(0); setStatus(e.target.value); }}>
              <option value="">All Statuses</option>
              {ALL_COMPLAINT_STATUSES.map((s) => (
                <option key={s} value={s}>{humanizeEnum(s)}</option>
              ))}
            </Select>

            <Select value={priority} onChange={(e) => { setPage(0); setPriority(e.target.value); }}>
              <option value="">All Priorities</option>
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
              <option value="URGENT">URGENT</option>
            </Select>

            <Select value={productId} onChange={(e) => { setPage(0); setProductId(e.target.value); }}>
              <option value="">All Products</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </Select>

            <div className="flex gap-2">
              <Input type="date" title="From date" value={fromDate} onChange={(e) => { setPage(0); setFromDate(e.target.value); }} />
              <Input type="date" title="To date" value={toDate} onChange={(e) => { setPage(0); setToDate(e.target.value); }} />
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {loading ? (
            <LoadingBlock label="Fetching complaints..." />
          ) : items.length === 0 ? (
            <EmptyState title="No complaints found" description="Try adjusting your search or filter criteria." />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-3 pr-3">Ticket ID</th>
                      <th className="py-3 pr-3">Customer Name</th>
                      <th className="py-3 pr-3">Mobile Number</th>
                      <th className="py-3 pr-3">Product</th>
                      <th className="py-3 pr-3">Complaint Category</th>
                      <th className="py-3 pr-3">Submitted</th>
                      <th className="py-3 pr-3">Priority</th>
                      <th className="py-3 pr-3">Assigned Technician</th>
                      <th className="py-3 pr-3">Status</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="py-3 pr-3 font-mono font-bold text-brand-navy whitespace-nowrap">{c.ticketId}</td>
                        <td className="py-3 pr-3 font-medium text-slate-900">{c.customerName}</td>
                        <td className="py-3 pr-3 text-slate-600">{c.customerMobile}</td>
                        <td className="py-3 pr-3 text-slate-800">{c.productName}</td>
                        <td className="py-3 pr-3 text-slate-600">{c.complaintCategory}</td>
                        <td className="py-3 pr-3 text-slate-500 whitespace-nowrap">{formatDate(c.createdAt)}</td>
                        <td className="py-3 pr-3"><PriorityBadge priority={c.priority} /></td>
                        <td className="py-3 pr-3 text-slate-700">
                          {c.assignedTechnician ? c.assignedTechnician.fullName : <span className="text-slate-400">Unassigned</span>}
                        </td>
                        <td className="py-3 pr-3"><StatusBadge status={c.status} /></td>
                        <td className="py-3 text-right">
                          <Link to={`/admin/complaints/${c.id}`}>
                            <Button size="sm" variant="outline">Manage</Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between text-xs text-slate-600">
                  <span>Page {page + 1} of {totalPages}</span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</Button>
                    <Button size="sm" variant="outline" disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
