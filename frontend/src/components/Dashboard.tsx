import React, { useState } from 'react';
import { useStore } from '../store';
import { TicketList } from './TicketList';
import { TicketDetail } from './TicketDetail';
import { CreateTicket } from './CreateTicket';
import { AdminPanel } from './AdminPanel';
import { PmClientList } from './PmClientList';
import { Reports } from './Reports';
import { LogOut, Plus, Ticket as TicketIcon, Users, BarChart2 } from 'lucide-react';
import { Notifications } from './Notifications';

export const Dashboard: React.FC = () => {
  const { currentUser, setCurrentUser } = useStore();
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [activeTab, setActiveTab] = useState<'tickets' | 'clients' | 'reports'>('tickets');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <header className="bg-white border-b border-slate-200 p-4 flex flex-wrap justify-between items-center gap-4 sticky top-0 z-10 shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 text-blue-700">
            <TicketIcon size={20} aria-hidden="true" />
            <h1 className="font-semibold text-xl tracking-tight text-slate-900">Ticketing</h1>
          </div>
          <div className="h-5 w-px bg-slate-300" aria-hidden="true"></div>
          <span className="text-sm font-medium text-slate-700" aria-label={`Logged in as ${currentUser?.name}`}>{currentUser?.name}</span>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700 bg-slate-200 px-2 py-1 rounded-md" aria-label={`Role: ${currentUser?.role}`}>
            {currentUser?.role}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {currentUser?.role === 'admin' && !selectedTicketId && !isCreating && (
            <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 mr-2">
              <button
                onClick={() => setActiveTab('tickets')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md flex items-center gap-2 transition-colors ${activeTab === 'tickets' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                <Users size={16} /> Users
              </button>
              <button
                onClick={() => setActiveTab('reports')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md flex items-center gap-2 transition-colors ${activeTab === 'reports' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                <BarChart2 size={16} /> Reports
              </button>
            </div>
          )}

          {currentUser?.role === 'pm' && !selectedTicketId && !isCreating && (
            <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 mr-2">
              <button
                onClick={() => setActiveTab('tickets')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md flex items-center gap-2 transition-colors ${activeTab === 'tickets' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                <TicketIcon size={16} /> Tickets
              </button>
              <button
                onClick={() => setActiveTab('clients')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md flex items-center gap-2 transition-colors ${activeTab === 'clients' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                <Users size={16} /> My Clients
              </button>
              <button
                onClick={() => setActiveTab('reports')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md flex items-center gap-2 transition-colors ${activeTab === 'reports' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                <BarChart2 size={16} /> Reports
              </button>
            </div>
          )}

          {(currentUser?.role === 'client' || currentUser?.role === 'client_poc') && !selectedTicketId && !isCreating && (
            <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 mr-2">
              <button
                onClick={() => setActiveTab('tickets')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md flex items-center gap-2 transition-colors ${activeTab === 'tickets' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                <TicketIcon size={16} /> Tickets
              </button>
              <button
                onClick={() => setActiveTab('reports')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md flex items-center gap-2 transition-colors ${activeTab === 'reports' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                <BarChart2 size={16} /> Reports
              </button>
            </div>
          )}

          {currentUser?.role !== 'admin' && !isCreating && !selectedTicketId && activeTab === 'tickets' && (
            <button
              onClick={() => setIsCreating(true)}
              aria-label="Create new ticket"
              className="flex items-center gap-2 bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:ring-offset-2 transition-colors shadow-sm"
            >
              <Plus size={16} aria-hidden="true" />
              New Ticket
            </button>
          )}
          
          <Notifications onSelectTicket={(id) => {
            setSelectedTicketId(id);
            setIsCreating(false);
            setActiveTab('tickets');
          }} />

          <button
            onClick={() => setCurrentUser(null)}
            aria-label="Log out"
            className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 rounded-lg px-2 py-1 transition-colors"
          >
            <LogOut size={16} aria-hidden="true" />
            Logout
          </button>
        </div>
      </header>

      <main className="w-full max-w-[1600px] mx-auto p-4 md:p-6">
        {currentUser?.role === 'admin' ? (
          activeTab === 'reports' ? <Reports /> : <AdminPanel />
        ) : currentUser?.role === 'pm' && activeTab === 'clients' && !selectedTicketId && !isCreating ? (
          <PmClientList />
        ) : activeTab === 'reports' && !selectedTicketId && !isCreating ? (
          <Reports />
        ) : isCreating ? (
          <CreateTicket onCancel={() => setIsCreating(false)} onSubmit={() => setIsCreating(false)} />
        ) : selectedTicketId ? (
          <TicketDetail ticketId={selectedTicketId} onBack={() => setSelectedTicketId(null)} />
        ) : (
          <TicketList onSelectTicket={setSelectedTicketId} />
        )}
      </main>
    </div>
  );
};
