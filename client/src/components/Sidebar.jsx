import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  KanbanSquare,
  MessageSquare,
  FileText,
  Code2,
  Video,
  FolderOpen,
  BarChart3,
  Users,
} from 'lucide-react';

const navItems = [
  { name: 'Dashboard', shortName: 'Home', path: '/', icon: LayoutDashboard },
  { name: 'Kanban', shortName: 'Kanban', path: '/kanban', icon: KanbanSquare },
  { name: 'Chat', shortName: 'Chat', path: '/chat', icon: MessageSquare },
  { name: 'Documents', shortName: 'Docs', path: '/documents', icon: FileText },
  { name: 'Code Studio', shortName: 'Code', path: '/code', icon: Code2 },
  { name: 'Meetings', shortName: 'Meet', path: '/meet', icon: Video },
  { name: 'Files', shortName: 'Files', path: '/files', icon: FolderOpen },
  { name: 'Analytics', shortName: 'Stats', path: '/analytics', icon: BarChart3 },
  { name: 'Team', shortName: 'Team', path: '/team', icon: Users, desktopOnly: true },
];

export default function Sidebar() {
  return (
    <>
      {/* Desktop Sidebar (hidden on mobile) */}
      <aside className="hidden md:flex w-64 bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950/95 text-slate-300 flex-col min-h-[calc(100vh-4rem)] border-r border-slate-800/80 shrink-0 shadow-xl">
        <div className="p-4 flex-1">
          <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-widest text-slate-500">
            Navigation
          </div>
          <nav className="space-y-1.5 mt-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? 'bg-gradient-to-r from-brand-500 via-indigo-600 to-brand-500 animate-gradient-x text-white shadow-lg shadow-brand-600/30 font-semibold scale-[1.01]'
                        : 'text-slate-400 hover:bg-white/10 hover:text-white hover:translate-x-1'
                    }`
                  }
                >
                  <Icon className="w-5 h-5 transition-transform duration-200 group-hover:scale-110" />
                  {item.name}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800/80">
          <div className="bg-gradient-to-br from-slate-800/80 to-indigo-950/80 border border-slate-700/60 rounded-xl p-3.5 text-xs text-slate-300 shadow-inner">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-semibold text-white">ML Status</span>
            </div>
            <p className="text-slate-400 text-[11px]">Delay Predictor v1.0 active</p>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar (< 768px, 390px phone screen) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-sm border-t border-slate-800 flex justify-around items-center gap-1 py-2 px-2 overflow-x-auto shadow-2xl">
        {navItems.filter((item) => !item.desktopOnly).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center shrink-0 gap-1 py-1 px-2 rounded-lg text-[10px] font-medium transition ${
                  isActive
                    ? 'text-brand-400 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{item.shortName || item.name}</span>
            </NavLink>
          );
        })}
      </nav>
    </>
  );
}
