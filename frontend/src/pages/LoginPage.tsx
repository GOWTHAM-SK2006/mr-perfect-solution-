import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Shield, Wrench, User } from 'lucide-react';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label } from '@/components/ui/FormControls';
import { useAuth } from '@/context/AuthContext';
import { extractErrorMessage } from '@/lib/api';
import type { RoleName } from '@/types/api';

const loginSchema = z.object({
  identifier: z.string().min(3, 'Enter your email or mobile number'),
  password: z.string().min(1, 'Password is required'),
});

type LoginValues = z.infer<typeof loginSchema>;

export const LoginPage: React.FC<{ portal?: RoleName }> = ({ portal = 'CUSTOMER' }) => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  const portalMeta =
    portal === 'ADMIN'
      ? { title: 'Admin Portal Sign In', desc: 'Authorized Mr. Perfect Solutions administrators only.', icon: Shield }
      : portal === 'TECHNICIAN'
        ? { title: 'Technician Portal Sign In', desc: 'Field service engineers access assigned service jobs.', icon: Wrench }
        : { title: 'Customer Support Sign In', desc: 'Sign in with your registered email address or mobile number.', icon: User };

  const Icon = portalMeta.icon;

  const onSubmit = async (values: LoginValues) => {
    setServerError(null);
    try {
      const user = await login(values.identifier, values.password, portal);
      if (user.mustChangePassword) {
        navigate('/change-password', { replace: true });
        return;
      }
      const from = (location.state as { from?: string } | null)?.from;
      if (from) {
        navigate(from, { replace: true });
        return;
      }
      if (user.role === 'ADMIN') navigate('/admin', { replace: true });
      else if (user.role === 'TECHNICIAN') navigate('/technician', { replace: true });
      else navigate('/customer/dashboard', { replace: true });
    } catch (err) {
      setServerError(extractErrorMessage(err));
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-12">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-brand-navy text-white flex items-center justify-center">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-xl text-brand-navy">{portalMeta.title}</CardTitle>
                <p className="text-xs text-slate-500 mt-0.5">{portalMeta.desc}</p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {serverError && (
              <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <Label htmlFor="identifier">Email or Mobile Number</Label>
                <Input id="identifier" placeholder="email@example.com or 9876543210" {...register('identifier')} />
                {errors.identifier && <p className="text-xs text-rose-600 mt-1">{errors.identifier.message}</p>}
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link to="/forgot-password" className="text-xs font-semibold text-brand-navy hover:underline mb-1.5">
                    Forgot password?
                  </Link>
                </div>
                <Input id="password" type="password" placeholder="Enter your password" {...register('password')} />
                {errors.password && <p className="text-xs text-rose-600 mt-1">{errors.password.message}</p>}
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? 'Signing In...' : 'Sign In'}
              </Button>
            </form>

            {portal === 'CUSTOMER' && (
              <p className="mt-5 text-center text-sm text-slate-600">
                New customer?{' '}
                <Link to="/register" className="font-semibold text-brand-navy hover:underline">
                  Create an account
                </Link>
              </p>
            )}

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-center gap-4 text-xs text-slate-500">
              {portal !== 'CUSTOMER' && <Link to="/login" className="hover:text-brand-navy">Customer Login</Link>}
              {portal !== 'TECHNICIAN' && <Link to="/technician/login" className="hover:text-brand-navy">Technician Login</Link>}
              {portal !== 'ADMIN' && <Link to="/admin/login" className="hover:text-brand-navy">Admin Login</Link>}
            </div>
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  );
};
