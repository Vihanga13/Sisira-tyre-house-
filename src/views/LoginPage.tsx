'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, ShieldCheck, Truck, User as UserIcon } from 'lucide-react';
import { BrandLogo } from '../components/layout/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';

export function LoginPage() {
  const { login, demoLogin, authStatus } = useAuth();
  const { notify } = useStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams?.get('from');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<'CUSTOMER' | 'ADMIN' | 'DELIVERY' | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Password reset state
  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetMsg, setResetMsg] = useState<string | null>(null);

  const routeByRole = (role: string) => {
    if (nextPath) return router.replace(nextPath);
    if (role === 'ADMIN') return router.replace('/admin');
    if (role === 'DELIVERY') return router.replace('/delivery');
    return router.replace('/account');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await login(email, password);
      notify(`Signed in as ${user.fullName}`, 'success');
      routeByRole(user.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (role: 'CUSTOMER' | 'ADMIN' | 'DELIVERY') => {
    setError(null);
    setDemoLoadingRole(role);
    try {
      const user = await demoLogin(role);
      notify(`Signed in as ${user.fullName}`, 'success');
      routeByRole(user.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in with demo account.');
    } finally {
      setDemoLoadingRole(null);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetMsg(null);
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/password-reset', {
        method: 'POST',
        body: JSON.stringify({ email: resetEmail }),
      });
      setResetMsg(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit reset request.');
    }
  };

  const demoAccounts: Array<{
    role: 'CUSTOMER' | 'ADMIN' | 'DELIVERY';
    title: string;
    subtitle: string;
    email: string;
    icon: typeof UserIcon;
  }> = [
    {
      role: 'ADMIN',
      title: 'Store Administrator',
      subtitle: 'Manage products, orders, inventory, deliveries, and CMS',
      email: authStatus?.staffAccounts.adminEmail || 'admin@sisiratyre.example',
      icon: ShieldCheck,
    },
    {
      role: 'DELIVERY',
      title: 'Delivery Rider (Nimal Perera)',
      subtitle: 'View assigned deliveries, update dispatch status, and share GPS',
      email: authStatus?.staffAccounts.deliveryEmail || 'delivery@sisiratyre.example',
      icon: Truck,
    },
    {
      role: 'CUSTOMER',
      title: 'Demo Customer (Tharindu Fernando)',
      subtitle: 'Inspect sample orders, saved addresses, and faster checkout',
      email: authStatus?.staffAccounts.customerEmail || 'tharindu@example.com',
      icon: UserIcon,
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Main Sign-In Card */}
      <div className="lg:col-span-6 border border-[#E5E4E4] bg-white p-7 sm:p-8">
        <BrandLogo variant="light" size="md" />

        <h1 className="mt-6 font-[family-name:var(--font-display)] text-3xl font-bold text-[#292929]">
          {resetMode ? 'Reset Your Password' : 'Sign In to Your Account'}
        </h1>
        <p className="mt-1.5 text-sm text-[#6B6B6B]">
          {resetMode
            ? 'Enter your registered email address to request reset instructions.'
            : 'Access customer orders, saved addresses, or authorized staff portals.'}
        </p>

        {error && (
          <div className="mt-5 p-3.5 border border-[#E83339] bg-[#FEF2F2] text-sm text-[#292929]">
            {error}
          </div>
        )}

        {resetMsg && (
          <div className="mt-5 p-3.5 border border-[#15803D] bg-[#F0FDF4] text-sm text-[#292929]">
            {resetMsg}
          </div>
        )}

        {resetMode ? (
          <form onSubmit={handlePasswordReset} className="mt-6 space-y-4">
            <div>
              <label htmlFor="reset-email" className="block text-xs font-semibold text-[#292929] mb-1">
                Registered Email *
              </label>
              <input
                id="reset-email"
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
              />
            </div>
            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#E83339] hover:bg-[#C82329] text-white text-sm font-semibold"
              >
                Send Reset Request
              </button>
              <button
                type="button"
                onClick={() => setResetMode(false)}
                className="text-sm font-medium text-[#6B6B6B] hover:text-[#292929]"
              >
                Back to Sign In
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-[#292929] mb-1">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="login-password" className="text-xs font-semibold text-[#292929]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setResetMode(true)}
                  className="text-xs text-[#E83339] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full px-6 py-3 bg-[#E83339] hover:bg-[#C82329] disabled:bg-[#9E9A9A] text-white text-sm font-semibold transition-colors"
            >
              {loading ? 'Signing In...' : 'Sign In'}
            </button>

            <p className="pt-3 text-xs text-[#6B6B6B] text-center">
              New customer?{' '}
              <Link href="/register" className="text-[#E83339] font-semibold hover:underline">
                Create a free account
              </Link>{' '}
              or continue with guest checkout.
            </p>
          </form>
        )}
      </div>

      {/* Right Column: Instant One-Click Dummy Logins OR Staff Reference */}
      <div className="lg:col-span-6 space-y-6">
        {authStatus?.demoLoginEnabled !== false ? (
          <div className="border border-[#292929] bg-[#292929] text-white p-7 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#E83339]">
              Instant Preview Access
            </p>
            <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold">
              Quick Demo Sign-In
            </h2>
            <p className="mt-2 text-xs text-[#E5E4E4]/80 leading-relaxed">
              Sign straight into any dummy account with one click—no environment variables or setup
              required.
            </p>

            <div className="mt-6 space-y-3">
              {demoAccounts.map((acc) => {
                const Icon = acc.icon;
                const isBusy = demoLoadingRole === acc.role;
                return (
                  <button
                    key={acc.role}
                    type="button"
                    disabled={demoLoadingRole !== null}
                    onClick={() => void handleDemoLogin(acc.role)}
                    className="w-full text-left p-4 bg-[#1C1C1C] hover:bg-black border border-white/15 hover:border-[#E83339] transition-colors flex items-center justify-between gap-4 disabled:opacity-60"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 bg-[#292929] border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-4 h-4 text-[#E83339]" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white">{acc.title}</p>
                        <p className="text-xs text-[#9E9A9A] mt-0.5">{acc.subtitle}</p>
                        <p className="text-[11px] font-mono text-[#E5E4E4]/75 mt-1 truncate">
                          {acc.email}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-[#E83339]">
                      {isBusy ? 'Entering...' : 'Enter'}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="border border-[#E5E4E4] bg-[#F7F7F7] p-7 space-y-3">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#292929]">
              Staff Portal Sign-In
            </h2>
            <p className="text-sm text-[#6B6B6B] leading-relaxed">
              Use your assigned Sisira Tyre House staff credentials on the sign-in form to access:
            </p>
            <ul className="text-xs text-[#292929] space-y-1.5 font-mono">
              <li>Admin Dashboard: admin@sisiratyre.example</li>
              <li>Delivery Portal: delivery@sisiratyre.example</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
