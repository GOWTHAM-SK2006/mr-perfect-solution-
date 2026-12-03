import React, { useEffect, useState } from 'react';
import { AlertTriangle, Plus, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { EmptyState, LoadingBlock, Modal } from '@/components/ui/Feedback';
import { Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { WarrantyBadge } from '@/components/StatusBadge';
import { api, extractErrorMessage } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import type { ApiResponse, CustomerSummaryDto, PagedResponse, Product, WarrantyRecordDto, WarrantyStatus } from '@/types/api';

export const AdminWarrantiesPage: React.FC = () => {
  const [records, setRecords] = useState<WarrantyRecordDto[]>([]);
  const [expiring, setExpiring] = useState<WarrantyRecordDto[]>([]);
  const [customers, setCustomers] = useState<CustomerSummaryDto[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [customerId, setCustomerId] = useState('');
  const [productId, setProductId] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [warrantyStartDate, setWarrantyStartDate] = useState('');
  const [warrantyEndDate, setWarrantyEndDate] = useState('');
  const [warrantyMonths, setWarrantyMonths] = useState('');
  const [warrantyStatus, setWarrantyStatus] = useState<WarrantyStatus>('ACTIVE');
  const [notes, setNotes] = useState('');

  const loadAll = async () => {
    try {
      const [wRes, eRes, cRes, pRes] = await Promise.all([
        api.get<ApiResponse<WarrantyRecordDto[]>>('/api/admin/warranties'),
        api.get<ApiResponse<WarrantyRecordDto[]>>('/api/admin/warranties/expiring?days=30'),
        api.get<ApiResponse<PagedResponse<CustomerSummaryDto>>>('/api/admin/customers?size=100'),
        api.get<ApiResponse<Product[]>>('/api/admin/products'),
      ]);
      setRecords(wRes.data.data || []);
      setExpiring(eRes.data.data || []);
      setCustomers(cRes.data.data.items || []);
      setProducts(pRes.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/api/admin/warranties', {
        customerId,
        productId,
        invoiceNumber: invoiceNumber || null,
        serialNumber: serialNumber || null,
        purchaseDate: purchaseDate || null,
        warrantyStartDate: warrantyStartDate || null,
        warrantyEndDate: warrantyEndDate || null,
        warrantyMonths: warrantyMonths !== '' ? Number(warrantyMonths) : null,
        warrantyStatus,
        notes: notes || null,
      });
      setModalOpen(false);
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  if (loading) return <LoadingBlock label="Loading warranty records..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Warranty Management</h1>
          <p className="text-sm text-slate-600 mt-1">Track verified purchase dates, invoice references, serial numbers, and expiry alerts.</p>
        </div>
        <Button
          variant="accent"
          onClick={() => {
            setCustomerId(customers[0]?.customerId || '');
            setProductId(products[0]?.id || '');
            setError(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Register Warranty Record
        </Button>
      </div>

      {expiring.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-sm text-amber-900">
            <strong>Warranty Expiry Alert:</strong> {expiring.length} product warranty record(s) expire within the next 30 days.
          </div>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand-navy" /> Warranty Records ({records.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {records.length === 0 ? (
            <EmptyState title="No warranty records created" description="Register warranties linked to customer invoices and serial numbers." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-slate-500 border-b">
                  <tr>
                    <th className="py-3 pr-3">Customer</th>
                    <th className="py-3 pr-3">Product</th>
                    <th className="py-3 pr-3">Invoice Ref.</th>
                    <th className="py-3 pr-3">Serial No.</th>
                    <th className="py-3 pr-3">Purchase Date</th>
                    <th className="py-3 pr-3">Start → End</th>
                    <th className="py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.map((w) => (
                    <tr key={w.id} className="hover:bg-slate-50">
                      <td className="py-3 pr-3 font-semibold">{w.customerName}<div className="text-xs text-slate-400">{w.customerMobile}</div></td>
                      <td className="py-3 pr-3">{w.productName}</td>
                      <td className="py-3 pr-3 text-slate-600">{w.invoiceNumber || '—'}</td>
                      <td className="py-3 pr-3 font-mono text-xs">{w.serialNumber || '—'}</td>
                      <td className="py-3 pr-3">{formatDate(w.purchaseDate)}</td>
                      <td className="py-3 pr-3">{formatDate(w.warrantyStartDate)} → {formatDate(w.warrantyEndDate)}</td>
                      <td className="py-3"><WarrantyBadge status={w.warrantyStatus} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Warranty Record" maxWidthClass="max-w-xl">
        <form onSubmit={handleCreate} className="space-y-4">
          {error && <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Customer *</Label>
              <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
                <option value="">-- Select Customer --</option>
                {customers.map((c) => <option key={c.customerId} value={c.customerId}>{c.fullName} ({c.mobileNumber})</option>)}
              </Select>
            </div>
            <div>
              <Label>Product *</Label>
              <Select value={productId} onChange={(e) => setProductId(e.target.value)} required>
                <option value="">-- Select Product --</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </div>
            <div><Label>Invoice Number</Label><Input value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} /></div>
            <div><Label>Serial Number</Label><Input value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} /></div>
            <div><Label>Purchase Date</Label><Input type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} /></div>
            <div><Label>Warranty Months (if calculating)</Label><Input type="number" min={0} value={warrantyMonths} onChange={(e) => setWarrantyMonths(e.target.value)} /></div>
            <div><Label>Warranty Start Date</Label><Input type="date" value={warrantyStartDate} onChange={(e) => setWarrantyStartDate(e.target.value)} /></div>
            <div><Label>Warranty End Date</Label><Input type="date" value={warrantyEndDate} onChange={(e) => setWarrantyEndDate(e.target.value)} /></div>
            <div className="sm:col-span-2">
              <Label>Status (computed automatically when end date provided)</Label>
              <Select value={warrantyStatus} onChange={(e) => setWarrantyStatus(e.target.value as WarrantyStatus)}>
                <option value="ACTIVE">Active</option>
                <option value="EXPIRING_SOON">Expiring Soon</option>
                <option value="EXPIRED">Expired</option>
                <option value="NOT_APPLICABLE">Not Applicable</option>
                <option value="UNKNOWN">Unknown</option>
              </Select>
            </div>
            <div className="sm:col-span-2"><Label>Notes</Label><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Warranty Record</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
