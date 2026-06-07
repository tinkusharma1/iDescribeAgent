import { useState } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Bot,
  GitBranch,
  Network,
  FileText,
  Search,
  FolderOpen,
  Database,
  Zap,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

const navItems = [
  { to: '/', label: 'Workspace', icon: LayoutDashboard },
  { to: '/projects', label: 'Projects', icon: FolderOpen },
  { to: '/repository', label: 'Agent Repository', icon: Database },
  { to: '/quick-analysis', label: 'Quick Analysis', icon: Zap },
  { to: '/agents', label: 'Agent Explorer', icon: Bot },
  { to: '/workflow', label: 'Workflow Viewer', icon: GitBranch },
  { to: '/architecture', label: 'Architecture', icon: Network },
  { to: '/documentation', label: 'Documentation', icon: FileText },
];

export default function Layout() {
  const { searchQuery, setSearchQuery, analysis } = useAppStore();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="flex h-screen bg-white">
      {/* Sidebar */}
      <aside className={`${sidebarCollapsed ? 'w-16' : 'w-64'} border-r border-slate-200 bg-slate-50 flex flex-col transition-all duration-300 relative`}>
        <div className={`p-5 border-b border-slate-200 ${sidebarCollapsed ? 'flex justify-center' : ''}`}>
          {sidebarCollapsed ? (
            <Bot className="w-6 h-6 text-primary-600" />
          ) : (
            <>
              <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Bot className="w-6 h-6 text-primary-600" />
                iDescribe
              </h1>
              <p className="text-xs text-slate-500 mt-1">Agent Analyzer & Visualizer</p>
            </>
          )}
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              title={sidebarCollapsed ? label : undefined}
              className={({ isActive }) =>
                `flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-3'} px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary-50 text-primary-700 border border-primary-200'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {!sidebarCollapsed && label}
            </NavLink>
          ))}
        </nav>

        {analysis && !sidebarCollapsed && (
          <div className="p-4 border-t border-slate-200">
            <div className="text-xs text-slate-500 mb-2">Quick Stats</div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-white rounded p-2 border border-slate-200">
                <div className="font-semibold text-slate-900">{analysis.statistics.totalAgents}</div>
                <div className="text-slate-500">Agents</div>
              </div>
              <div className="bg-white rounded p-2 border border-slate-200">
                <div className="font-semibold text-slate-900">{analysis.statistics.totalTools}</div>
                <div className="text-slate-500">Tools</div>
              </div>
            </div>
          </div>
        )}

        {/* Collapse/Expand toggle button */}
        <div className="p-3 border-t border-slate-200">
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <>
                <PanelLeftClose className="w-4 h-4" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="h-14 border-b border-slate-200 flex items-center px-6 gap-4">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search agents, tools, workflows..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto p-6 bg-white">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
