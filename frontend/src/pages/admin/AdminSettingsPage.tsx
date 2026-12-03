import React, { useEffect, useState } from 'react';
import { Save, Shield } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { LoadingBlock } from '@/components/ui/Feedback';
import { Input, Label } from '@/components/ui/FormControls';
import { useAuth } from '@/context/AuthContext';
import { api, extractErrorMessage } from '@/lib/api';
import { formatDateTime } from '@/lib/utils';
import type { ApiResponse, AuditLogDto, PagedResponse, SettingDto } from '@/types/api';

export const AdminSettingsPage: React.FC = () => {
  const { refreshPublicSettings } = useAuth();
  const [settings, setSettings] = useState<SettingDto[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [auditLogs, setAuditLogs] = useState<AuditLogDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<ApiResponse<SettingDto[]>>('/api/admin/settings'),
      api.get<ApiResponse<PagedResponse<AuditLogDto>>>('/api/admin/audit-logs?page=0&size=25'),
    ])
      .then(([sRes, aRes]) => {
        const list = sRes.data.data || [];
        setSettings(list);
        const map: Record<string, string> = {};
        list.forEach((s) => {
          map[s.settingKey] = s.settingValue;
        });
        setValues(map);
        setAuditLogs(aRes.data.data.items || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    setError(null);
    try {
      await api.put('/api/admin/settings', { settings: values });
      await refreshPublicSettings();
      setFeedback('Company contact details and platform settings saved.');
      const aRes = await api.get<ApiResponse<PagedResponse<AuditLogDto>>>('/api/admin/audit-logs?page=0&size=25');
      setAuditLogs(aRes.data.data.items || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingBlock label="Loading company settings..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Company Contact Settings & Audit Logs</h1>
        <p className="text-sm text-slate-600 mt-1">
          Verify and update published Chennai & Hyderabad office information, SLA threshold, and review audit activity.
        </p>
      </div>

      {feedback && <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{feedback}</div>}
      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

      <Card>
        <CardHeader><CardTitle>Configurable Company & Platform Settings</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {settings.map((s) => (
                <div key={s.id}>
                  <Label>{s.description || s.settingKey}</Label>
                  <Input
                    value={values[s.settingKey] ?? ''}
                    onChange={(e) => setValues({ ...values, [s.settingKey]: e.target.value })}
                  />
                  <span className="text-[11px] text-slate-400">
                    Key: {s.settingKey} · {s.isPublic ? 'Displayed publicly' : 'Internal only'}
                  </span>
                </div>
              ))}
            </div>
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Settings'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Shield className="h-4 w-4 text-brand-navy" /> Recent Audit Trail</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="uppercase text-slate-500 border-b">
                <tr>
                  <th className="py-2 pr-3">Timestamp</th>
                  <th className="py-2 pr-3">Actor</th>
                  <th className="py-2 pr-3">Action</th>
                  <th className="py-2 pr-3">Entity</th>
                  <th className="py-2">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-3 whitespace-nowrap text-slate-500">{formatDateTime(a.createdAt)}</td>
                    <td className="py-2.5 pr-3 font-medium">{a.actorEmail || 'System'} ({a.actorRole || 'SYSTEM'})</td>
                    <td className="py-2.5 pr-3 font-semibold text-brand-navy">{a.actionType}</td>
                    <td className="py-2.5 pr-3">{a.entityType}</td>
                    <td className="py-2.5 text-slate-600">{a.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
