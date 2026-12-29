'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BrandLogo } from '../components/layout/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export function RegisterPage() {
  const { register } = useAuth();
  const { notify } = useStore();
  const router = useRouter();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicleInfo, setVehicleInfo] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await register({ fullName, email, phone, password, vehicleInfo: vehicleInfo || undefined });
      notify('Welcome to Sisira Tyre House! Your account is ready.', 'success');
      router.replace('/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-12">
      <div className="border border-[#E5E4E4] bg-white p-7 sm:p-8">
        <BrandLogo variant="light" size="md" />
        <h1 className="mt-6 font-[family-name:var(--font-display)] text-3xl font-bold text-[#292929]">
          Create Customer Account
        </h1>
        <p className="mt-1 text-sm text-[#6B6B6B]">
          Save delivery addresses, view purchase history, and track active orders in one place.
        </p>

        {error && (
          <div className="mt-5 p-3.5 border border-[#E83339] bg-[#FEF2F2] text-sm text-[#292929]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold text-[#292929] mb-1">
              Full Name *
            </label>
            <input
              id="reg-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold text-[#292929] mb-1">
                Email Address *
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
              />
            </div>
            <div>
              <label htmlFor="reg-phone" className="block text-xs font-semibold text-[#292929] mb-1">
                Mobile Phone *
              </label>
              <input
                id="reg-phone"
                type="tel"
                required
                placeholder="077 123 4567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-vehicle" className="block text-xs font-semibold text-[#292929] mb-1">
              Vehicle & Tyre Size (Optional)
            </label>
            <input
              id="reg-vehicle"
              type="text"
              placeholder="e.g. Toyota Corolla 2019 (205/55 R16)"
              value={vehicleInfo}
              onChange={(e) => setVehicleInfo(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-pw" className="block text-xs font-semibold text-[#292929] mb-1">
                Password (min 8 chars) *
              </label>
              <input
                id="reg-pw"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
              />
            </div>
            <div>
              <label htmlFor="reg-pw2" className="block text-xs font-semibold text-[#292929] mb-1">
                Confirm Password *
              </label>
              <input
                id="reg-pw2"
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full px-6 py-3 bg-[#E83339] hover:bg-[#C82329] disabled:bg-[#9E9A9A] text-white text-sm font-semibold transition-colors"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>

          <p className="pt-2 text-xs text-[#6B6B6B] text-center">
            Already registered?{' '}
            <Link href="/login" className="text-[#E83339] font-semibold hover:underline">
              Sign in here
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
