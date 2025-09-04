'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError('Invalid credentials');
      } else {
        router.push('/dashboard');
      }
    } catch (error) {
      setError('An error occurred during login');
    } finally {
      setIsLoading(false);
    }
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
            <span className="ml-4 text-sm text-malachite">auth@timemanager:~/login$</span>
          </div>
        </div>

        {/* Terminal Body */}
        <div className="terminal-border border-t-0 rounded-b-lg bg-black p-6">
          {/* ASCII Header */}
          <pre className="text-sea-green text-xs mb-6 text-center terminal-glow">
{`
╔═══════════════════════════╗
║        USER LOGIN         ║
║     Authentication        ║
╚═══════════════════════════╝
`}
          </pre>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-malachite text-sm mb-2">
                user@timemanager:~$ email --input
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-black terminal-border text-malachite p-3 rounded terminal-focus font-mono text-sm"
                placeholder="user@domain.com"
                required
              />
            </div>

            <div>
              <label className="block text-malachite text-sm mb-2">
                user@timemanager:~$ password --secure
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-black terminal-border text-malachite p-3 rounded terminal-focus font-mono text-sm"
                placeholder="••••••••"
                required
              />
            </div>

            {error && (
              <div className="terminal-border p-3 rounded bg-dark-green-100">
                <p className="text-terminal-error text-sm">
                  ERROR: {error}
                </p>
              </div>
            )}

            <div className="space-y-3">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full terminal-border px-4 py-3 rounded bg-sea-green text-black hover:bg-malachite transition-colors font-semibold disabled:opacity-50"
              >
                {isLoading ? 'AUTHENTICATING...' : 'LOGIN'}
              </button>

              <div className="text-center text-pakistan-green text-sm">
                <span>user@timemanager:~$ </span>
                <Link 
                  href="/auth/register"
                  className="text-sea-green hover:text-malachite transition-colors"
                >
                  register --new-user
                </Link>
              </div>
            </div>
          </form>

          <div className="mt-6 pt-4 border-t border-terminal-border text-center text-xs text-pakistan-green">
            <p>Time Management System v1.0.0-alpha</p>
            <p>Secure Authentication Module</p>
          </div>
        </div>
      </div>
    </div>
  );
}