'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

/**
 * Screen 17 · Protected Staff Admin Login (ADMIN-01)
 */
export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@vibeloop.app');
  const [password, setPassword] = useState('AdminPass99');
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch('/api/v1/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'login', email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Login failed');
      return;
    }
    if (!['moderator', 'admin'].includes(data.user?.role)) {
      setError('Access denied: Staff Moderator or Admin role required (ADMIN-01).');
      return;
    }
    router.push('/admin');
  };

  return (
    <main style={{ maxWidth: 420, margin: '88px auto', padding: 28, background: '#1C2030', borderRadius: 18, border: '1px solid #34394C' }}>
      <Link href="/" style={{ color: '#9D95FF', fontSize: 12, textDecoration: 'none', fontWeight: 700 }}>
        ← Return to Public Feed
      </Link>
      <div style={{ fontSize: 12, color: '#9D95FF', fontWeight: 700, marginTop: 14 }}>
        VibeLoop Trust & Safety
      </div>
      <h1 style={{ fontSize: 22, fontWeight: 800, marginTop: 6 }}>Moderator Sign In</h1>
      <p style={{ fontSize: 13, color: '#A8AEC2', marginBottom: 18 }}>
        Restricted to authorized Trust & Safety staff.
      </p>

      {error && (
        <div style={{ padding: 10, borderRadius: 10, background: 'rgba(244,63,94,0.15)', border: '1px solid #F43F5E', color: '#FDA4AF', fontSize: 13, marginBottom: 12 }}>
          {error}
        </div>
      )}

      <form onSubmit={handleLogin}>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #34394C', background: '#10131D', color: '#FFF', marginBottom: 12, boxSizing: 'border-box' }}
        />
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #34394C', background: '#10131D', color: '#FFF', marginBottom: 16, boxSizing: 'border-box' }}
        />
        <button
          type="submit"
          style={{ width: '100%', padding: 12, borderRadius: 10, border: 'none', background: '#7466F5', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer' }}
        >
          Authenticate & Open Dashboard →
        </button>
      </form>
    </main>
  );
}
