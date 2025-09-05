export default function Home() {
  return (
    <div className="min-h-screen bg-black text-malachite font-mono p-8">
      <div className="max-w-4xl mx-auto">
        {/* Terminal Header */}
        <div className="terminal-border rounded-t-lg bg-dark-green p-3 mb-0">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-terminal-error"></div>
            <div className="w-3 h-3 rounded-full bg-terminal-warning"></div>
            <div className="w-3 h-3 rounded-full bg-terminal-success"></div>
            <span className="ml-4 text-sm text-malachite">user@timemanager:~$</span>
          </div>
        </div>

        {/* Terminal Body */}
        <div className="terminal-border border-t-0 rounded-b-lg bg-black p-6 min-h-[500px]">
          {/* ASCII Art Header */}
          <pre className="text-sea-green text-xs sm:text-sm mb-6 terminal-glow">
{`
╔════════════════════════════════════════╗
║        TIME MANAGEMENT SYSTEM          ║
║              v1.0.0-alpha              ║
╚════════════════════════════════════════╝
`}
          </pre>

          {/* Terminal Commands */}
          <div className="space-y-3">
            <div>
              <span className="text-malachite">user@timemanager:~$</span>
              <span className="text-sea-green ml-2">./startup.sh</span>
            </div>
            
            <div className="ml-4 text-pakistan-green">
              <p>Initializing AI-powered time management system...</p>
              <p>Loading terminal theme... <span className="text-terminal-success">[OK]</span></p>
              <p>Connecting to database... <span className="text-terminal-success">[OK]</span></p>
              <p>Starting AI agents... <span className="text-terminal-success">[OK]</span></p>
            </div>

            <div className="mt-6">
              <span className="text-malachite">user@timemanager:~$</span>
              <span className="text-sea-green ml-2">status</span>
            </div>

            <div className="ml-4 space-y-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="terminal-border p-3 rounded bg-dark-green-100">
                  <h3 className="text-malachite font-semibold mb-2">SYSTEM STATUS</h3>
                  <ul className="text-sm space-y-1 text-pakistan-green">
                    <li>● Next.js 15.5.2 <span className="text-terminal-success">RUNNING</span></li>
                    <li>● Database <span className="text-terminal-success">CONNECTED</span></li>
                    <li>● AI Agents <span className="text-terminal-success">ACTIVE</span></li>
                    <li>● Terminal Theme <span className="text-terminal-success">LOADED</span></li>
                  </ul>
                </div>

                <div className="terminal-border p-3 rounded bg-dark-green-100">
                  <h3 className="text-malachite font-semibold mb-2">SPRINT PROGRESS</h3>
                  <ul className="text-sm space-y-1 text-pakistan-green">
                    <li>✓ Environment Setup</li>
                    <li>✓ Next.js Initialization</li>
                    <li className="text-terminal-warning">→ Terminal Theme (90%)</li>
                    <li>○ Database Setup</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <span className="text-malachite">user@timemanager:~$</span>
              <span className="text-sea-green ml-2">help</span>
            </div>

            <div className="ml-4 text-pakistan-green text-sm">
              <p>Available commands:</p>
              <ul className="mt-2 space-y-1 ml-4">
                <li><span className="text-sea-green">login</span> - Authenticate user</li>
                <li><span className="text-sea-green">schedule</span> - View AI-optimized schedule</li>
                <li><span className="text-sea-green">analyze</span> - Get productivity insights</li>
                <li><span className="text-sea-green">optimize</span> - Run schedule optimization</li>
                <li><span className="text-sea-green">status</span> - System status check</li>
              </ul>
            </div>

            <div className="mt-6 pt-4 border-t border-terminal-border">
              <div className="flex flex-col sm:flex-row gap-4">
                <a 
                  href="/auth/register"
                  className="terminal-border px-4 py-2 rounded bg-sea-green text-black hover:bg-malachite transition-colors font-semibold text-center inline-block"
                >
                  INITIALIZE SYSTEM
                </a>
                <a 
                  href="/auth/login"
                  className="terminal-border px-4 py-2 rounded bg-transparent text-malachite hover:bg-dark-green transition-colors text-center inline-block"
                >
                  VIEW DOCUMENTATION
                </a>
              </div>
            </div>

            <div className="mt-8">
              <span className="text-malachite">user@timemanager:~$</span>
              <span className="text-malachite ml-2 animate-pulse">█</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center text-xs text-pakistan-green">
          <p>AI-Powered Time Management System | Sprint 01 - Foundation Setup</p>
          <p>wherehobbiesbloom.com | Built with Next.js & Terminal Aesthetic</p>
        </div>
      </div>
    </div>
  );
}
