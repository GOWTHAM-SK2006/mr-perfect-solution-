import React, { useEffect, useState } from 'react';
import { Edit2, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { LoadingBlock, Modal } from '@/components/ui/Feedback';
import { Input, Label } from '@/components/ui/FormControls';
import { api, extractErrorMessage } from '@/lib/api';
import type { ApiResponse, TechnicianDto } from '@/types/api';

export const AdminTechniciansPage: React.FC = () => {
  const [techs, setTechs] = useState<TechnicianDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TechnicianDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [initialPassword, setInitialPassword] = useState('');
  const [employeeCode, setEmployeeCode] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [serviceZone, setServiceZone] = useState('');
  const [available, setAvailable] = useState(true);
  const [active, setActive] = useState(true);

  const loadTechs = async () => {
    try {
      const res = await api.get<ApiResponse<TechnicianDto[]>>('/api/admin/technicians');
      setTechs(res.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTechs();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setFullName('');
    setEmail('');
    setMobileNumber('');
    setInitialPassword('');
    setEmployeeCode('');
    setSpecialization('CCTV & IP Surveillance');
    setServiceZone('Chennai');
    setAvailable(true);
    setActive(true);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (t: TechnicianDto) => {
    setEditing(t);
    setFullName(t.fullName);
    setEmail(t.email);
    setMobileNumber(t.mobileNumber);
    setEmployeeCode(t.employeeCode);
    setSpecialization(t.specialization);
    setServiceZone(t.serviceZone || '');
    setAvailable(t.available);
    setActive(t.active);
    setError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (editing) {
        await api.put(`/api/admin/technicians/${editing.id}`, {
          fullName,
          mobileNumber,
          specialization,
          serviceZone,
          available,
          active,
        });
      } else {
        await api.post('/api/admin/technicians', {
          fullName,
          email,
          mobileNumber,
          initialPassword,
          employeeCode,
          specialization,
          serviceZone,
        });
      }
      setModalOpen(false);
      await loadTechs();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  if (loading) return <LoadingBlock label="Loading technicians..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Technician Management</h1>
          <p className="text-sm text-slate-600 mt-1">Manage field engineers, service zones, and job workloads.</p>
        </div>
        <Button variant="accent" onClick={openCreate}>
          <UserPlus className="h-4 w-4" /> Add Technician
        </Button>
      </div>

      <Card>
        <CardHeader><CardTitle>Field Service Technicians ({techs.length})</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 border-b">
                <tr>
                  <th className="py-3 pr-3">Emp. Code</th>
                  <th className="py-3 pr-3">Name</th>
                  <th className="py-3 pr-3">Mobile / Email</th>
                  <th className="py-3 pr-3">Specialization</th>
                  <th className="py-3 pr-3">Zone</th>
                  <th className="py-3 pr-3">Active / Completed</th>
                  <th className="py-3 pr-3">Status</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {techs.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-3 font-mono font-bold text-brand-navy">{t.employeeCode}</td>
                    <td className="py-3 pr-3 font-semibold text-slate-900">{t.fullName}</td>
                    <td className="py-3 pr-3 text-slate-600">
                      <div>{t.mobileNumber}</div>
                      <div className="text-xs text-slate-400">{t.email}</div>
                    </td>
                    <td className="py-3 pr-3 text-slate-700">{t.specialization}</td>
                    <td className="py-3 pr-3 text-slate-600">{t.serviceZone || '—'}</td>
                    <td className="py-3 pr-3 font-medium">
                      <span className="text-amber-700">{t.activeJobsCount} active</span> ·{' '}
                      <span className="text-emerald-700">{t.completedJobsCount} done</span>
                    </td>
                    <td className="py-3 pr-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${t.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                        {t.active ? (t.available ? 'Active' : 'Busy') : 'Deactivated'}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <Button size="sm" variant="outline" onClick={() => openEdit(t)}>
                        <Edit2 className="h-3.5 w-3.5" /> Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Technician' : 'Add Field Technician'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Full Name *</Label>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </div>
            <div>
              <Label>Employee Code *</Label>
              <Input value={employeeCode} onChange={(e) => setEmployeeCode(e.target.value)} disabled={!!editing} required />
            </div>
            <div>
              <Label>Email *</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={!!editing} required />
            </div>
            <div>
              <Label>Mobile Number *</Label>
              <Input value={mobileNumber} onChange={(e) => setMobileNumber(e.target.value)} required />
            </div>
            {!editing && (
              <div className="sm:col-span-2">
                <Label>Initial Password (min 8 chars) *</Label>
                <Input type="password" minLength={8} value={initialPassword} onChange={(e) => setInitialPassword(e.target.value)} required />
              </div>
            )}
            <div>
              <Label>Specialization *</Label>
              <Input value={specialization} onChange={(e) => setSpecialization(e.target.value)} required />
            </div>
            <div>
              <Label>Service Zone</Label>
              <Input value={serviceZone} onChange={(e) => setServiceZone(e.target.value)} />
            </div>
          </div>
          {editing && (
            <div className="flex gap-6 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" checked={available} onChange={(e) => setAvailable(e.target.checked)} /> Available</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Active Account</label>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? 'Update Technician' : 'Create Technician'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
