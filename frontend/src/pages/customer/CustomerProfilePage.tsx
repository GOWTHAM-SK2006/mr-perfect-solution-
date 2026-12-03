import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Edit3, KeyRound, LogOut, Mail, MapPin, Phone, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { EmptyState, LoadingBlock } from '@/components/ui/Feedback';
import { Input, Label } from '@/components/ui/FormControls';
import { WarrantyBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import { api, extractErrorMessage } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import type { ApiResponse, CustomerProfile, WarrantyRecordDto } from '@/types/api';

export const CustomerProfilePage: React.FC = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [warranties, setWarranties] = useState<WarrantyRecordDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<ApiResponse<CustomerProfile>>('/api/customer/profile'),
      api.get<ApiResponse<WarrantyRecordDto[]>>('/api/customer/warranties'),
    ])
      .then(([pRes, wRes]) => {
        setProfile(pRes.data.data);
        setWarranties(wRes.data.data || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await api.put<ApiResponse<CustomerProfile>>('/api/customer/profile', {
        fullName: profile.fullName,
        address: profile.address,
        city: profile.city,
        state: profile.state,
        pinCode: profile.pinCode,
        alternatePhone: profile.alternatePhone || '',
      });
      setProfile(res.data.data);
      setMessage('Profile updated successfully.');
      setEditing(false);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingBlock label="Loading profile & warranties..." />;
  if (!profile) return null;

  const initials = profile.fullName
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Profile Hero Card */}
      <Card className="rounded-2xl border-slate-200/90 overflow-hidden">
        <div className="bg-gradient-to-r from-brand-navy-dark via-brand-navy to-[#0A608A] px-5 py-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="h-14 w-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-lg font-extrabold shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold truncate">{profile.fullName}</h1>
              <p className="text-xs text-brand-sky font-medium truncate">{profile.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              className="bg-white text-brand-navy hover:bg-slate-100 rounded-xl"
              onClick={() => {
                setMessage(null);
                setError(null);
                setEditing((v) => !v);
              }}
            >
              {editing ? <X className="h-3.5 w-3.5" /> : <Edit3 className="h-3.5 w-3.5" />}
              {editing ? 'Cancel Edit' : 'Edit Profile'}
            </Button>
            <Link to="/change-password">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="bg-white/10 text-white border-white/30 hover:bg-white/20 rounded-xl"
              >
                <KeyRound className="h-3.5 w-3.5" /> Password
              </Button>
            </Link>
          </div>
        </div>

        <CardContent className="p-4 sm:p-6">
          {message && (
            <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-800">
              {message}
            </div>
          )}
          {error && (
            <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {!editing ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                <Phone className="h-4 w-4 text-brand-navy shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs text-slate-500 block">Mobile Number</span>
                  <strong className="text-slate-900">{profile.mobileNumber}</strong>
                  {profile.alternatePhone && (
                    <span className="block text-xs text-slate-500 mt-0.5">Alt: {profile.alternatePhone}</span>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                <Mail className="h-4 w-4 text-brand-navy shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <span className="text-xs text-slate-500 block">Email Address</span>
                  <strong className="text-slate-900 break-all">{profile.email}</strong>
                </div>
              </div>

              <div className="sm:col-span-2 flex items-start gap-3 rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                <MapPin className="h-4 w-4 text-brand-navy shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs text-slate-500 block">Registered Service Address</span>
                  <p className="font-medium text-slate-900 mt-0.5">
                    {profile.address}, {profile.city}, {profile.state} – {profile.pinCode}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Full Name</Label>
                <Input
                  value={profile.fullName}
                  onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label>Registered Mobile</Label>
                <Input value={profile.mobileNumber} disabled />
              </div>
              <div>
                <Label>Email Address</Label>
                <Input value={profile.email} disabled />
              </div>
              <div>
                <Label>Alternate Phone</Label>
                <Input
                  type="tel"
                  value={profile.alternatePhone || ''}
                  onChange={(e) => setProfile({ ...profile, alternatePhone: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <Label>Address</Label>
                <Input
                  value={profile.address}
                  onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label>City</Label>
                <Input
                  value={profile.city}
                  onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label>State</Label>
                <Input
                  value={profile.state}
                  onChange={(e) => setProfile({ ...profile, state: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label>PIN Code</Label>
                <Input
                  value={profile.pinCode}
                  onChange={(e) => setProfile({ ...profile, pinCode: e.target.value })}
                  required
                />
              </div>
              <div className="sm:col-span-2 pt-2 flex flex-col sm:flex-row gap-2.5">
                <Button type="submit" className="min-h-[46px] rounded-xl flex-1 sm:flex-initial" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Profile Changes'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-[46px] rounded-xl"
                  onClick={() => setEditing(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Warranty Product Cards */}
      <Card className="rounded-2xl border-slate-200/90">
        <CardHeader className="px-4 sm:px-6 py-4 flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <ShieldCheck className="h-5 w-5 text-brand-navy" /> Purchased Products & Warranties
          </CardTitle>
          <span className="text-xs font-semibold text-slate-500">{warranties.length} records</span>
        </CardHeader>
        <CardContent className="p-4 sm:p-6">
          {warranties.length === 0 ? (
            <EmptyState
              title="No warranty records linked yet"
              description="Once our admin team verifies your purchase invoice, your covered products and warranty expiry dates appear here."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {warranties.map((w) => (
                <div
                  key={w.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 text-sm sm:text-base break-words">{w.productName}</h3>
                      {w.productModel && (
                        <p className="text-xs text-slate-500 mt-0.5">Model: {w.productModel}</p>
                      )}
                    </div>
                    <WarrantyBadge status={w.warrantyStatus} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-white rounded-xl p-3 border border-slate-100">
                    <div>
                      <span className="text-slate-400 block">Serial Number</span>
                      <span className="font-semibold text-slate-800 break-all">{w.serialNumber || '—'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Invoice Ref</span>
                      <span className="font-semibold text-slate-800 break-all">{w.invoiceNumber || '—'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Purchase Date</span>
                      <span className="font-semibold text-slate-800">{formatDate(w.purchaseDate)}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Warranty Expiry</span>
                      <span className="font-semibold text-slate-800">{formatDate(w.warrantyEndDate)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Mobile Sign Out Button */}
      <div className="lg:hidden">
        <Button
          type="button"
          variant="outline"
          className="w-full min-h-[48px] rounded-2xl text-rose-600 border-rose-200 hover:bg-rose-50"
          onClick={async () => {
            await logout();
            navigate('/login');
          }}
        >
          <LogOut className="h-4 w-4" /> Sign Out of MR. PERFECT CARE
        </Button>
      </div>
    </div>
  );
};
