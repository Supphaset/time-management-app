'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Account created successfully! Redirecting to login...');
        setTimeout(() => {
          router.push('/auth/login');
        }, 2000);
      } else {
        setError(data.error || 'Registration failed');
      }
    } catch (error) {
      setError('An error occurred during registration');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="min-h-screen bg-black text-malachite font-mono flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Terminal Header */}
        <div className="terminal-border rounded-t-lg bg-dark-green p-3 mb-0">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-terminal-error"></div>
            <div className="w-3 h-3 rounded-full bg-terminal-warning"></div>
            <div className="w-3 h-3 rounded-full bg-terminal-success"></div>
            <span className="ml-4 text-sm text-malachite">auth@timemanager:~/register$</span>
          </div>
        </div>

        {/* Terminal Body */}
        <div className="terminal-border border-t-0 rounded-b-lg bg-black p-6">
          {/* ASCII Header */}
          <pre className="text-sea-green text-xs mb-6 text-center terminal-glow">
{`
╔═══════════════════════════╗
║      NEW USER SETUP       ║
║      Registration         ║
╚═══════════════════════════╝
`}
          </pre>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-malachite text-sm mb-2">
                user@timemanager:~$ name --display
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full bg-black terminal-border text-malachite p-3 rounded terminal-focus font-mono text-sm"
                placeholder="Your Display Name"
              />
            </div>

            <div>
              <label className="block text-malachite text-sm mb-2">
                user@timemanager:~$ email --unique --required
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full bg-black terminal-border text-malachite p-3 rounded terminal-focus font-mono text-sm"
                placeholder="user@domain.com"
                required
              />
            </div>

            <div>
              <label className="block text-malachite text-sm mb-2">
                user@timemanager:~$ password --secure --min-length=6
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="w-full bg-black terminal-border text-malachite p-3 rounded terminal-focus font-mono text-sm"
                placeholder="••••••••"
                required
                minLength={6}
              />
            </div>

            <div>
              <label className="block text-malachite text-sm mb-2">
                user@timemanager:~$ timezone --auto-detected
              </label>
              <input
                type="text"
                name="timezone"
                value={formData.timezone}
                onChange={handleChange}
                className="w-full bg-black terminal-border text-malachite p-3 rounded terminal-focus font-mono text-sm"
                placeholder="UTC"
              />
            </div>

            {error && (
              <div className="terminal-border p-3 rounded bg-dark-green-100">
                <p className="text-terminal-error text-sm">
                  ERROR: {error}
                </p>
              </div>
            )}

            {success && (
              <div className="terminal-border p-3 rounded bg-dark-green-100">
                <p className="text-terminal-success text-sm">
                  SUCCESS: {success}
                </p>
              </div>
            )}

            <div className="space-y-3">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full terminal-border px-4 py-3 rounded bg-sea-green text-black hover:bg-malachite transition-colors font-semibold disabled:opacity-50"
              >
                {isLoading ? 'CREATING ACCOUNT...' : 'REGISTER'}
              </button>

              <div className="text-center text-pakistan-green text-sm">
                <span>user@timemanager:~$ </span>
                <Link 
                  href="/auth/login"
                  className="text-sea-green hover:text-malachite transition-colors"
                >
                  login --existing-user
                </Link>
              </div>
            </div>
          </form>

          <div className="mt-6 pt-4 border-t border-terminal-border text-center text-xs text-pakistan-green">
            <p>Time Management System v1.0.0-alpha</p>
            <p>User Registration Module</p>
          </div>
        </div>
      </div>
    </div>
  );
}