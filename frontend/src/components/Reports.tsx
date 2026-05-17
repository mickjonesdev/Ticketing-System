import React, { useMemo, useState } from 'react';
import { useStore } from '../store';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Ticket } from '../types';
import { CustomReport } from './CustomReport';
import { PeriodSelector } from './PeriodSelector';
import { Period, filterTicketsByPeriod } from '../utils/dateUtils';

const COLORS = ['#3b82f6', '#f59e0b', '#10b981', '#64748b'];
const PRIORITY_COLORS = ['#ef4444', '#f59e0b', '#3b82f6'];

export const Reports: React.FC = () => {
  const { tickets, users, currentUser } = useStore();
  const [activeTab, setActiveTab] = useState<'overview' | 'custom'>('overview');
  const [period, setPeriod] = useState<Period>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  if (!currentUser) return null;

  const roleTickets = useMemo(() => {
    if (currentUser.role === 'admin') {
      return tickets.filter(t => !t.deletedAt);
    } else if (currentUser.role === 'pm') {
      const myClientIds = users
        .filter(u => u.role === 'client' && u.assignedPmId === currentUser.id)
        .map(u => u.id);
      return tickets.filter(t => !t.deletedAt && myClientIds.includes(t.clientId));
    } else if (currentUser.role === 'client') {
      return tickets.filter(t => !t.deletedAt && t.clientId === currentUser.id);
    } else if (currentUser.role === 'client_poc') {
      return tickets.filter(t => !t.deletedAt && t.clientId === currentUser.parentClientId);
    }
    return [];
  }, [tickets, currentUser, users]);

  const relevantTickets = useMemo(() => {
    return filterTicketsByPeriod(roleTickets, period, customStart, customEnd);
  }, [roleTickets, period, customStart, customEnd]);

  const statusData = useMemo(() => {
    const counts = { open: 0, 'in-progress': 0, resolved: 0, closed: 0 };
    relevantTickets.forEach(t => {
      if (counts[t.status] !== undefined) counts[t.status]++;
    });
    return [
      { name: 'Open', value: counts.open },
      { name: 'In Progress', value: counts['in-progress'] },
      { name: 'Resolved', value: counts.resolved },
      { name: 'Closed', value: counts.closed },
    ];
  }, [relevantTickets]);

  const priorityData = useMemo(() => {
    const counts = { high: 0, medium: 0, low: 0 };
    relevantTickets.forEach(t => {
      if (counts[t.priority] !== undefined) counts[t.priority]++;
    });
    return [
      { name: 'High', value: counts.high },
      { name: 'Medium', value: counts.medium },
      { name: 'Low', value: counts.low },
    ];
  }, [relevantTickets]);

  const clientData = useMemo(() => {
    if (currentUser.role !== 'admin' && currentUser.role !== 'pm') return [];
    const counts: Record<string, number> = {};
    relevantTickets.forEach(t => {
      counts[t.clientId] = (counts[t.clientId] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([clientId, count]) => {
        const client = users.find(u => u.id === clientId);
        return { name: client?.name || 'Unknown', tickets: count };
      })
      .sort((a, b) => b.tickets - a.tickets)
      .slice(0, 5);
  }, [relevantTickets, currentUser.role, users]);

  const developerData = useMemo(() => {
    if (currentUser.role !== 'admin' && currentUser.role !== 'pm') return [];
    const counts: Record<string, number> = {};
    relevantTickets.forEach(t => {
      if (t.assignedDeveloperIds && t.assignedDeveloperIds.length > 0) {
        t.assignedDeveloperIds.forEach(id => {
          counts[id] = (counts[id] || 0) + 1;
        });
      }
    });
    return Object.entries(counts)
      .map(([devId, count]) => {
        const dev = users.find(u => u.id === devId);
        return { name: dev?.name || 'Unknown', tickets: count };
      })
      .sort((a, b) => b.tickets - a.tickets)
      .slice(0, 5);
  }, [relevantTickets, currentUser.role, users]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Reports & Analytics</h2>
          <p className="text-sm text-slate-600 mt-1">
            {currentUser.role === 'admin' && 'System-wide overview of all tickets.'}
            {currentUser.role === 'pm' && 'Overview of tickets for your assigned clients.'}
            {(currentUser.role === 'client' || currentUser.role === 'client_poc') &&
              'Overview of your support tickets.'}
          </p>
        </div>

        {(currentUser.role === 'admin' || currentUser.role === 'pm') && (
          <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                activeTab === 'overview'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab('custom')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                activeTab === 'custom'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Custom Report
            </button>
          </div>
        )}
      </div>

      {activeTab === 'custom' ? (
        <CustomReport />
      ) : (
        <>
          {/* Period Selector */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Filter by period</p>
            <PeriodSelector
              value={period}
              onChange={setPeriod}
              customStart={customStart}
              customEnd={customEnd}
              onCustomStartChange={setCustomStart}
              onCustomEndChange={setCustomEnd}
            />
          </div>

          {/* Summary cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Total Tickets
              </h3>
              <p className="text-3xl font-bold text-slate-900">{relevantTickets.length}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1">Open</h3>
              <p className="text-3xl font-bold text-blue-600">{statusData[0].value}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1">
                In Progress
              </h3>
              <p className="text-3xl font-bold text-amber-500">{statusData[1].value}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Resolved/Closed
              </h3>
              <p className="text-3xl font-bold text-emerald-600">
                {statusData[2].value + statusData[3].value}
              </p>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 mb-6">Tickets by Status</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 mb-6">Tickets by Priority</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={priorityData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      {priorityData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PRIORITY_COLORS[index % PRIORITY_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {(currentUser.role === 'admin' || currentUser.role === 'pm') && (
              <>
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                  <h3 className="text-lg font-bold text-slate-900 mb-6">
                    Top Clients (by Ticket Volume)
                  </h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={clientData} layout="vertical" margin={{ left: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                        <XAxis type="number" allowDecimals={false} />
                        <YAxis dataKey="name" type="category" width={100} />
                        <Tooltip />
                        <Bar dataKey="tickets" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                  <h3 className="text-lg font-bold text-slate-900 mb-6">
                    Top Developers (by Assigned Tickets)
                  </h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={developerData} layout="vertical" margin={{ left: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                        <XAxis type="number" allowDecimals={false} />
                        <YAxis dataKey="name" type="category" width={100} />
                        <Tooltip />
                        <Bar dataKey="tickets" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
};
