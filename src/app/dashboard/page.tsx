'use client';

import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/login');
    }
  }, [status, router]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-black text-malachite font-mono flex items-center justify-center">
        <div className="text-center">
          <div className="terminal-glow text-sea-green">Loading...</div>
        </div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <div className="min-h-screen bg-black text-malachite font-mono p-8">
      <div className="max-w-4xl mx-auto">
        {/* Terminal Header */}
        <div className="terminal-border rounded-t-lg bg-dark-green p-3 mb-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-terminal-error"></div>
              <div className="w-3 h-3 rounded-full bg-terminal-warning"></div>
              <div className="w-3 h-3 rounded-full bg-terminal-success"></div>
              <span className="ml-4 text-sm text-malachite">
                {session.user?.email}@timemanager:~/dashboard$
              </span>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: '/' })}
              className="text-xs text-terminal-error hover:text-terminal-warning transition-colors"
            >
              logout
            </button>
          </div>
        </div>

        {/* Terminal Body */}
        <div className="terminal-border border-t-0 rounded-b-lg bg-black p-6">
          {/* ASCII Header */}
          <pre className="text-sea-green text-xs sm:text-sm mb-6 terminal-glow">
{`
╔════════════════════════════════════════╗
║           WELCOME TO DASHBOARD         ║
║        AI-Powered Time Management      ║
╚════════════════════════════════════════╝
`}
          </pre>

          {/* Welcome Message */}
          <div className="mb-6">
            <div className="text-malachite">
              user@timemanager:~$ whoami
            </div>
            <div className="ml-4 text-pakistan-green">
              <p>Hello, {session.user?.name || session.user?.email}!</p>
              <p>Authentication successful. Welcome to your dashboard.</p>
              <p>Status: <span className="text-terminal-success">AUTHENTICATED</span></p>
            </div>
          </div>

          {/* System Status */}
          <div className="mb-6">
            <div className="text-malachite">
              user@timemanager:~$ system --status
            </div>
            <div className="ml-4 space-y-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="terminal-border p-3 rounded bg-dark-green-100">
                  <h3 className="text-malachite font-semibold mb-2">USER INFO</h3>
                  <ul className="text-sm space-y-1 text-pakistan-green">
                    <li>Email: {session.user?.email}</li>
                    <li>Name: {session.user?.name || 'Not set'}</li>
                    <li>Session: <span className="text-terminal-success">ACTIVE</span></li>
                  </ul>
                </div>

                <div className="terminal-border p-3 rounded bg-dark-green-100">
                  <h3 className="text-malachite font-semibold mb-2">NEXT FEATURES</h3>
                  <ul className="text-sm space-y-1 text-pakistan-green">
                    <li>○ AI Schedule Optimization</li>
                    <li>○ Task Management</li>
                    <li>○ Time Tracking</li>
                    <li>○ Analytics Dashboard</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Available Commands */}
          <div className="mb-6">
            <div className="text-malachite">
              user@timemanager:~$ help --commands
            </div>
            <div className="ml-4 text-pakistan-green text-sm">
              <p>Available commands (coming in Sprint 02):</p>
              <ul className="mt-2 space-y-1 ml-4">
                <li><span className="text-sea-green">schedule</span> - View AI-optimized schedule</li>
                <li><span className="text-sea-green">tasks</span> - Manage tasks and goals</li>
                <li><span className="text-sea-green">analyze</span> - Get productivity insights</li>
                <li><span className="text-sea-green">optimize</span> - Run schedule optimization</li>
              </ul>
            </div>
          </div>

          <div className="mt-8">
            <span className="text-malachite">user@timemanager:~$</span>
            <span className="text-malachite ml-2 animate-pulse">█</span>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center text-xs text-pakistan-green">
          <p>Sprint 01 - Foundation Complete | Authentication System Active</p>
          <p>Next: Sprint 02 - AI Agents & Core Functionality</p>
        </div>
      </div>
    </div>
  );
}