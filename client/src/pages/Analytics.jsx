import React, { useState, useEffect } from 'react';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { BarChart3, CheckCircle2, AlertTriangle, Users, TrendingUp, RefreshCw } from 'lucide-react';
import api from '../api/client';
import { useWorkspace } from '../context/WorkspaceContext';
import toast from 'react-hot-toast';

const STATUS_COLORS = {
  todo: '#94a3b8',
  in_progress: '#f59e0b',
  review: '#6366f1',
  done: '#10b981',
};

const PRIORITY_COLORS = {
  low: '#10b981',
  medium: '#f59e0b',
  high: '#ef4444',
};

export default function Analytics() {
  const { orgId } = useWorkspace();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    if (!orgId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await api.get(`/analytics/overview/${orgId}`);
      setData(res.data);
    } catch (err) {
      console.error('Failed to load analytics', err);
      toast.error('Failed to load live analytics data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [orgId]);

  const statusChartData = (data?.tasks_by_status || []).map((s) => ({
    name: s.status.replace('_', ' ').toUpperCase(),
    value: s.count,
    color: STATUS_COLORS[s.status] || '#cbd5e1',
  }));

  const workloadChartData = (data?.member_workload || []).map((m) => ({
    name: m.name,
    tasks: m.task_count,
  }));

  const priorityChartData = (data?.tasks_by_priority || []).map((p) => ({
    priority: p.priority.toUpperCase(),
    count: p.count,
    fill: PRIORITY_COLORS[p.priority] || '#cbd5e1',
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Project &amp; Team Analytics
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Live SQL aggregations verified directly against PostgreSQL.
          </p>
        </div>
        <button
          onClick={fetchAnalytics}
          className="self-start sm:self-auto flex items-center gap-2 px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-sm font-semibold transition shadow-sm"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh Metrics
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="relative overflow-hidden bg-white/95 dark:bg-slate-900/90 backdrop-blur-sm rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm hover:shadow-xl card-interactive animate-fade-up">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-slate-600 to-slate-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total Project Tasks</span>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">{data?.summary?.total_tasks || 0}</p>
        </div>
        <div style={{ animationDelay: '75ms' }} className="relative overflow-hidden bg-white/95 dark:bg-slate-900/90 backdrop-blur-sm rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm hover:shadow-xl card-interactive animate-fade-up">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Completion Rate</span>
          <p className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-2">{data?.summary?.completion_rate || 0}%</p>
        </div>
        <div style={{ animationDelay: '150ms' }} className="relative overflow-hidden bg-white/95 dark:bg-slate-900/90 backdrop-blur-sm rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm hover:shadow-xl card-interactive animate-fade-up">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-brand-500 to-indigo-500" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Completed Tasks</span>
          <p className="text-3xl font-extrabold text-brand-600 dark:text-brand-400 mt-2">{data?.summary?.completed_tasks || 0}</p>
        </div>
        <div style={{ animationDelay: '225ms' }} className="relative overflow-hidden bg-white/95 dark:bg-slate-900/90 backdrop-blur-sm rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm hover:shadow-xl card-interactive animate-fade-up">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-rose-500 to-pink-500" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Overdue Tasks</span>
          <p className="text-3xl font-extrabold text-rose-600 dark:text-rose-400 mt-2">{data?.summary?.overdue_tasks || 0}</p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Distribution */}
        <div className="bg-white/95 dark:bg-slate-900/90 backdrop-blur-sm rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm">
          <h3 className="font-bold text-slate-900 dark:text-white text-base mb-4">Tasks by Workflow Stage</h3>
          <div className="h-64">
            {statusChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {statusChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">No task data yet</div>
            )}
          </div>
        </div>

        {/* Member Workload */}
        <div className="bg-white/95 dark:bg-slate-900/90 backdrop-blur-sm rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm">
          <h3 className="font-bold text-slate-900 dark:text-white text-base mb-4">Member Workload (Active Tasks)</h3>
          <div className="h-64">
            {workloadChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={workloadChartData}>
                  <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="tasks" fill="#0284c7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">No workload data yet</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
