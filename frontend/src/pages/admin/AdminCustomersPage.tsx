import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Eye, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { EmptyState, LoadingBlock, Modal } from '@/components/ui/Feedback';
import { Input, Label } from '@/components/ui/FormControls';
import { api, extractErrorMessage } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import type { ApiResponse, CustomerDetailDto, CustomerSummaryDto, PagedResponse } from '@/types/api';

export const AdminCustomersPage: React.FC = () => {
  const [customers, setCustomers] = useState<CustomerSummaryDto[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<CustomerDetailDto | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    customerId: '',
    fullName: '',
    email: '',
    mobileNumber: '',
    address: '',
    city: '',
    state: '',
    pinCode: '',
    alternatePhone: '',
    auditReason: '',
  });
  const [error, setError] = useState<string | null>(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: '0', size: '50' });
      if (search.trim()) params.set('query', search.trim());
      const res = await api.get<ApiResponse<PagedResponse<CustomerSummaryDto>>>(`/api/admin/customers?${params}`);
      setCustomers(res.data.data.items);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const openDetail = async (id: string) => {
    const res = await api.get<ApiResponse<CustomerDetailDto>>(`/api/admin/customers/${id}`);
    setDetail(res.data.data);
  };

  const openEdit = async (id: string) => {
    const res = await api.get<ApiResponse<CustomerDetailDto>>(`/api/admin/customers/${id}`);
    const p = res.data.data.profile;
    setEditForm({
      customerId: p.customerId,
      fullName: p.fullName,
      email: p.email,
      mobileNumber: p.mobileNumber,
      address: p.address,
      city: p.city,
      state: p.state,
      pinCode: p.pinCode,
      alternatePhone: p.alternatePhone || '',
      auditReason: '',
    });
    setError(null);
    setEditOpen(true);
  };

  const saveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.put(`/api/admin/customers/${editForm.customerId}`, editForm);
      setEditOpen(false);
      await loadCustomers();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Customer Management</h1>
        <p className="text-sm text-slate-600 mt-1">View registered customers, purchased items, service history, and audited profile edits.</p>
      </div>

      <Card>
        <CardHeader>
          <div className="relative max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
            <Input className="pl-9" placeholder="Search by name, mobile, email, or city..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <LoadingBlock label="Loading customers..." />
          ) : customers.length === 0 ? (
            <EmptyState title="No customers found" description="Registered customers appear here automatically." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-slate-500 border-b">
                  <tr>
                    <th className="py-3 pr-3">Customer Name</th>
                    <th className="py-3 pr-3">Mobile</th>
                    <th className="py-3 pr-3">Email</th>
                    <th className="py-3 pr-3">City / State</th>
                    <th className="py-3 pr-3">Total Complaints</th>
                    <th className="py-3 pr-3">Joined</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customers.map((c) => (
                    <tr key={c.customerId} className="hover:bg-slate-50">
                      <td className="py-3 pr-3 font-semibold text-slate-900">{c.fullName}</td>
                      <td className="py-3 pr-3">{c.mobileNumber}</td>
                      <td className="py-3 pr-3 text-slate-600">{c.email}</td>
                      <td className="py-3 pr-3">{c.city}, {c.state}</td>
                      <td className="py-3 pr-3 font-bold text-brand-navy">{c.totalComplaints}</td>
                      <td className="py-3 pr-3 text-slate-500">{formatDate(c.createdAt)}</td>
                      <td className="py-3 text-right space-x-2 whitespace-nowrap">
                        <Button size="sm" variant="outline" onClick={() => void openDetail(c.customerId)}>
                          <Eye className="h-3.5 w-3.5" /> Profile
                        </Button>
                        <Button size="sm" variant="secondary" onClick={() => void openEdit(c.customerId)}>
                          <Edit2 className="h-3.5 w-3.5" /> Edit
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Customer Profile Detail Modal */}
      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.profile.fullName || 'Customer Profile'} maxWidthClass="max-w-2xl">
        {detail && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 border p-4">
              <div><span className="text-xs text-slate-500 block">Mobile</span><strong>{detail.profile.mobileNumber}</strong></div>
              <div><span className="text-xs text-slate-500 block">Email</span><strong>{detail.profile.email}</strong></div>
              <div className="col-span-2"><span className="text-xs text-slate-500 block">Address</span>{detail.profile.address}, {detail.profile.city}, {detail.profile.state} - {detail.profile.pinCode}</div>
              <div><span className="text-xs text-slate-500 block">Total Complaints</span><strong>{detail.totalComplaints}</strong></div>
              <div><span className="text-xs text-slate-500 block">Active / Resolved</span>{detail.activeComplaints} active · {detail.resolvedComplaints} resolved</div>
            </div>

            <div>
              <h4 className="font-bold text-slate-900 mb-2">Purchased Products ({detail.purchasedProducts.length})</h4>
              {detail.purchasedProducts.length === 0 ? (
                <p className="text-slate-500">No purchased products recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {detail.purchasedProducts.map((pp) => (
                    <div key={pp.id} className="rounded-lg border p-3 flex justify-between">
                      <div>
                        <p className="font-semibold">{pp.productName}</p>
                        <p className="text-xs text-slate-500">Serial: {pp.serialNumber || '—'} · Invoice: {pp.invoiceNumber || '—'}</p>
                      </div>
                      <span className="text-xs text-slate-500">{formatDate(pp.purchaseDate)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Audited Edit Modal */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Update Customer Contact (Audited)">
        <form onSubmit={saveCustomer} className="space-y-3">
          {error && <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">{error}</div>}
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Full Name *</Label><Input value={editForm.fullName} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} required /></div>
            <div><Label>Mobile *</Label><Input value={editForm.mobileNumber} onChange={(e) => setEditForm({ ...editForm, mobileNumber: e.target.value })} required /></div>
            <div className="col-span-2"><Label>Email *</Label><Input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} required /></div>
            <div className="col-span-2"><Label>Address *</Label><Input value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} required /></div>
            <div><Label>City *</Label><Input value={editForm.city} onChange={(e) => setEditForm({ ...editForm, city: e.target.value })} required /></div>
            <div><Label>State *</Label><Input value={editForm.state} onChange={(e) => setEditForm({ ...editForm, state: e.target.value })} required /></div>
            <div><Label>PIN Code *</Label><Input value={editForm.pinCode} onChange={(e) => setEditForm({ ...editForm, pinCode: e.target.value })} required /></div>
            <div><Label>Alternate Phone</Label><Input value={editForm.alternatePhone} onChange={(e) => setEditForm({ ...editForm, alternatePhone: e.target.value })} /></div>
            <div className="col-span-2">
              <Label>Audit Reason (Required for compliance log) *</Label>
              <Input value={editForm.auditReason} onChange={(e) => setEditForm({ ...editForm, auditReason: e.target.value })} placeholder="e.g. Customer requested phone update via call" required />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button type="submit">Save & Log Audit</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
