import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label } from '@/components/ui/FormControls';
import { api, extractErrorMessage } from '@/lib/api';
import type { ApiResponse } from '@/types/api';

export const ForgotPasswordPage: React.FC = () => {
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setStatusMsg(null);
    try {
      const res = await api.post<ApiResponse<{ processed: boolean; emailSent: boolean; message: string }>>(
        '/api/auth/forgot-password',
        { identifier }
      );
      setStatusMsg(res.data.message);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-12">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl text-brand-navy">Forgot Password</CardTitle>
            <p className="text-xs text-slate-500 mt-1">
              Enter your registered email address or mobile number to request a password reset.
            </p>
          </CardHeader>
          <CardContent>
            {statusMsg && (
              <div className="mb-4 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
                {statusMsg}
              </div>
            )}
            {error && (
              <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <Label htmlFor="identifier">Registered Email or Mobile</Label>
                <Input
                  id="identifier"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  placeholder="you@example.com"
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Sending Request...' : 'Request Password Reset'}
              </Button>
            </form>

            <div className="mt-4 flex justify-between text-xs text-slate-600">
              <Link to="/login" className="hover:text-brand-navy">Back to Login</Link>
              <Link to="/reset-password" className="text-brand-navy font-semibold hover:underline">Have a reset token?</Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  );
};
