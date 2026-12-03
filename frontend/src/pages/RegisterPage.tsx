import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label } from '@/components/ui/FormControls';
import { useAuth } from '@/context/AuthContext';
import { extractErrorMessage } from '@/lib/api';

const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Full name is required'),
    mobileNumber: z.string().regex(/^[0-9+\-\s]{10,18}$/, 'Enter a valid mobile number'),
    email: z.string().email('Enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    address: z.string().min(4, 'Address is required'),
    city: z.string().min(2, 'City is required'),
    state: z.string().min(2, 'State is required'),
    pinCode: z.string().regex(/^[A-Za-z0-9\-\s]{4,12}$/, 'Enter a valid PIN code'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterValues = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const { register: registerCustomer } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterValues) => {
    setServerError(null);
    try {
      await registerCustomer(values);
      navigate('/customer/dashboard', { replace: true });
    } catch (err) {
      setServerError(extractErrorMessage(err));
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-2xl mx-auto px-4 py-10">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl text-brand-navy">Customer Registration</CardTitle>
            <p className="text-sm text-slate-600 mt-1">
              Create your MR. PERFECT CARE account to submit and track complaints or service requests.
            </p>
          </CardHeader>
          <CardContent>
            {serverError && (
              <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="fullName">Full Name *</Label>
                  <Input id="fullName" placeholder="e.g. Karthik Subramanian" {...register('fullName')} />
                  {errors.fullName && <p className="text-xs text-rose-600 mt-1">{errors.fullName.message}</p>}
                </div>

                <div>
                  <Label htmlFor="mobileNumber">Mobile Number *</Label>
                  <Input id="mobileNumber" placeholder="e.g. 9876543210" {...register('mobileNumber')} />
                  {errors.mobileNumber && <p className="text-xs text-rose-600 mt-1">{errors.mobileNumber.message}</p>}
                </div>
              </div>

              <div>
                <Label htmlFor="email">Email Address *</Label>
                <Input id="email" type="email" placeholder="you@example.com" {...register('email')} />
                {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="password">Password *</Label>
                  <Input id="password" type="password" placeholder="Min. 8 characters" {...register('password')} />
                  {errors.password && <p className="text-xs text-rose-600 mt-1">{errors.password.message}</p>}
                </div>

                <div>
                  <Label htmlFor="confirmPassword">Confirm Password *</Label>
                  <Input id="confirmPassword" type="password" placeholder="Re-enter password" {...register('confirmPassword')} />
                  {errors.confirmPassword && <p className="text-xs text-rose-600 mt-1">{errors.confirmPassword.message}</p>}
                </div>
              </div>

              <div>
                <Label htmlFor="address">Address *</Label>
                <Input id="address" placeholder="Door No, Street, Landmark" {...register('address')} />
                {errors.address && <p className="text-xs text-rose-600 mt-1">{errors.address.message}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="city">City *</Label>
                  <Input id="city" placeholder="Chennai" {...register('city')} />
                  {errors.city && <p className="text-xs text-rose-600 mt-1">{errors.city.message}</p>}
                </div>
                <div>
                  <Label htmlFor="state">State *</Label>
                  <Input id="state" placeholder="Tamil Nadu" {...register('state')} />
                  {errors.state && <p className="text-xs text-rose-600 mt-1">{errors.state.message}</p>}
                </div>
                <div>
                  <Label htmlFor="pinCode">PIN Code *</Label>
                  <Input id="pinCode" placeholder="600100" {...register('pinCode')} />
                  {errors.pinCode && <p className="text-xs text-rose-600 mt-1">{errors.pinCode.message}</p>}
                </div>
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? 'Creating Account...' : 'Create Customer Account'}
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-600">
              Already registered?{' '}
              <Link to="/login" className="font-semibold text-brand-navy hover:underline">
                Sign in here
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  );
};
