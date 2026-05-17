import React, { useMemo, useState } from 'react';
import { useStore } from '../store';
import { Ticket } from '../types';
import { Clock, AlertCircle, Filter, LayoutList, LayoutGrid, Lock, RotateCcw, Trash2, XCircle } from 'lucide-react';

interface TicketListProps {
  onSelectTicket: (id: string) => void;
}

export const TicketList: React.FC<TicketListProps> = ({ onSelectTicket }) => {
  const {
    tickets,
    currentUser,
    users,
    assignTicket,
    updateTicketStatus,
    deleteTicket,
    restoreTicket,
    permanentlyDeleteTicket,
    projects
  } = useStore();

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [assignerFilter, setAssignerFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'list' | 'board'>('list');

  const filteredTickets = useMemo(() => {
    if (!currentUser) return [];
    
    let result = tickets;
    
    if (currentUser.role === 'client') {
      result = result.filter(t => t.clientId === currentUser.id && !t.isPrivate);
    } else if (currentUser.role === 'client_poc') {
      result = result.filter(t => t.clientId === currentUser.parentClientId && !t.isPrivate);
    } else if (currentUser.role === 'pm') {
      const assignedClientIds = users.filter(u => u.role === 'client' && u.assignedPmId === currentUser.id).map(u => u.id);
      result = result.filter(t => assignedClientIds.includes(t.clientId));
    } else if (currentUser.role === 'developer') {
      result = result.filter(t => (t.assignedDeveloperIds || []).includes(currentUser.id));
    }

    if (statusFilter === 'deleted') {
      result = result.filter(t => t.deletedAt);
    } else if (statusFilter === 'archived') {
      result = result.filter(t => !t.deletedAt && t.isArchived);
    } else {
      result = result.filter(t => !t.deletedAt);
    }

    if (statusFilter === 'archived') {
      result = result.filter(t => t.isArchived);
    } else if (statusFilter !== 'deleted') {
      result = result.filter(t => !t.isArchived);
      if (statusFilter !== 'all') {
        result = result.filter(t => t.status === statusFilter);
      }
    }
    
    if (priorityFilter !== 'all') {
      result = result.filter(t => t.priority === priorityFilter);
    }
    
    if (statusFilter !== 'deleted' && assigneeFilter !== 'all') {
      if (assigneeFilter === 'unassigned') {
        result = result.filter(t => !t.assignedDeveloperIds || t.assignedDeveloperIds.length === 0);
      } else {
        result = result.filter(t => (t.assignedDeveloperIds || []).includes(assigneeFilter));
      }
    }

    if (statusFilter !== 'deleted' && assignerFilter !== 'all') {
      if (assignerFilter === 'unassigned') {
        result = result.filter(t => !t.assignerId);
      } else {
        result = result.filter(t => t.assignerId === assignerFilter);
      }
    }

    return result;
  }, [tickets, currentUser, statusFilter, priorityFilter, assigneeFilter, assignerFilter]);

  const developers = users.filter(u => u.role === 'developer');
  const assigners = users.filter(u => u.role === 'pm' || u.role === 'developer');
  const canManageDeletedTickets = currentUser?.role === 'admin' || currentUser?.role === 'pm';

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-slate-100 text-slate-800 border-slate-300';
      case 'in-progress': return 'bg-blue-50 text-blue-800 border-blue-300';
      case 'resolved': return 'bg-emerald-50 text-emerald-800 border-emerald-300';
      case 'closed': return 'bg-slate-100 text-slate-600 border-slate-300';
      default: return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high': return <AlertCircle size={14} className="text-rose-600" aria-hidden="true" />;
      case 'medium': return <AlertCircle size={14} className="text-amber-600" aria-hidden="true" />;
      case 'low': return <AlertCircle size={14} className="text-blue-600" aria-hidden="true" />;
      default: return null;
    }
  };

  const getDisplayName = (ticket: Ticket) => {
    const assignees = users.filter(u => (ticket.assignedDeveloperIds || []).includes(u.id));
    if (assignees.length === 0) return <span className="italic text-slate-400">Unassigned</span>;
    
    if ((currentUser?.role === 'client' || currentUser?.role === 'client_poc') && assignees.some(a => a.role === 'developer')) {
      const client = users.find(u => u.id === ticket.clientId);
      const pm = users.find(u => u.id === client?.assignedPmId);
      return pm ? pm.name : 'Support Team';
    }
    return assignees.map(a => a.name).join(', ');
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-300 overflow-hidden">
      <div className="p-4 border-b border-slate-300 bg-slate-50 flex flex-wrap gap-4 items-center" role="search" aria-label="Filter tickets">
        <div className="flex items-center gap-2 mr-2">
          <Filter size={16} className="text-slate-600" aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">Filters</span>
        </div>
        
        <select 
          aria-label="Filter by status"
          value={statusFilter} 
          onChange={e => setStatusFilter(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 text-slate-800 font-medium shadow-sm transition-all"
        >
          <option value="all">All Statuses</option>
          <option value="open">Open</option>
          <option value="in-progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
          <option value="archived">Archived</option>
          {canManageDeletedTickets && <option value="deleted">Deleted</option>}
        </select>

        <select 
          aria-label="Filter by priority"
          value={priorityFilter} 
          onChange={e => setPriorityFilter(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 text-slate-800 font-medium shadow-sm transition-all"
        >
          <option value="all">All Priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        {currentUser?.role !== 'developer' && (
          <select 
            aria-label="Filter by assignee"
            value={assigneeFilter} 
            onChange={e => setAssigneeFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 text-slate-800 font-medium shadow-sm transition-all"
          >
            <option value="all">All Assignees</option>
            <option value="unassigned">Unassigned</option>
            {developers.map(dev => (
              <option key={dev.id} value={dev.id}>{dev.name}</option>
            ))}
          </select>
        )}

        {currentUser?.role === 'developer' && (
          <select 
            aria-label="Filter by assigner"
            value={assignerFilter} 
            onChange={e => setAssignerFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 text-slate-800 font-medium shadow-sm transition-all"
          >
            <option value="all">All Assigners</option>
            <option value="unassigned">Self / Unassigned</option>
            {assigners.map(assigner => (
              <option key={assigner.id} value={assigner.id}>{assigner.name}</option>
            ))}
          </select>
        )}

        <div className="flex bg-slate-200 p-1 rounded-lg ml-auto">
          <button
            onClick={() => setViewMode('list')}
            className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            aria-label="List view"
          >
            <LayoutList size={16} />
          </button>
          <button
            onClick={() => setViewMode('board')}
            className={`p-1.5 rounded-md transition-colors ${viewMode === 'board' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            aria-label="Board view"
          >
            <LayoutGrid size={16} />
          </button>
        </div>
      </div>

      {viewMode === 'board' ? (
        <div className="p-4 overflow-x-auto bg-slate-50 min-h-[500px]">
          <div className="flex gap-4 md:gap-6 min-w-max lg:min-w-full">
            {['open', 'in-progress', 'resolved', 'closed'].map(status => (
              <div 
                key={status} 
                className="w-80 lg:w-auto lg:flex-1 lg:min-w-[250px] flex flex-col bg-slate-100 rounded-xl border border-slate-200 max-h-[800px]"
                onDragOver={(e) => {
                  if (currentUser?.role !== 'client' && currentUser?.role !== 'client_poc') {
                    e.preventDefault();
                    e.currentTarget.classList.add('bg-slate-200');
                  }
                }}
                onDragLeave={(e) => {
                  if (currentUser?.role !== 'client' && currentUser?.role !== 'client_poc') {
                    e.currentTarget.classList.remove('bg-slate-200');
                  }
                }}
                onDrop={(e) => {
                  if (currentUser?.role !== 'client' && currentUser?.role !== 'client_poc') {
                    e.preventDefault();
                    e.currentTarget.classList.remove('bg-slate-200');
                    const ticketId = e.dataTransfer.getData('ticketId');
                    if (ticketId) {
                      updateTicketStatus(ticketId, status as any);
                    }
                  }
                }}
              >
                <div className="p-3 border-b border-slate-200 flex items-center justify-between bg-slate-100 rounded-t-xl">
                  <h3 className="font-bold text-slate-700 uppercase text-sm tracking-wider">{status.replace('-', ' ')}</h3>
                  <span className="bg-slate-200 text-slate-600 text-xs font-bold px-2 py-1 rounded-full">
                    {filteredTickets.filter(t => t.status === status).length}
                  </span>
                </div>
                <div className="p-3 flex-1 overflow-y-auto flex flex-col gap-3">
                  {filteredTickets.filter(t => t.status === status).map(ticket => (
                    <div
                      key={ticket.id}
                      draggable={currentUser?.role !== 'client' && currentUser?.role !== 'client_poc'}
                      onDragStart={(e) => {
                        if (currentUser?.role !== 'client' && currentUser?.role !== 'client_poc') {
                          e.dataTransfer.setData('ticketId', ticket.id);
                        }
                      }}
                      onClick={() => onSelectTicket(ticket.id)}
                      className={`bg-white p-4 rounded-lg shadow-sm border border-slate-200 cursor-pointer hover:border-blue-400 hover:shadow-md transition-all group ${currentUser?.role === 'client' || currentUser?.role === 'client_poc' ? 'cursor-default hover:border-slate-200 hover:shadow-sm' : ''}`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-500 font-medium">#{ticket.id}</span>
                          {ticket.isPrivate && <Lock size={12} className="text-slate-400" aria-label="Private ticket" />}
                        </div>
                        <div className="flex items-center gap-1 text-xs capitalize font-medium text-slate-700">
                          {getPriorityIcon(ticket.priority)}
                        </div>
                      </div>
                      <h4 className="font-medium text-slate-900 mb-3 group-hover:text-blue-700 transition-colors leading-snug">{ticket.title}</h4>
                      
                      <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100">
                        <div className="text-xs text-slate-600 truncate max-w-[120px]">
                          {getDisplayName(ticket)}
                        </div>
                        {ticket.projectId && (
                          <div className="text-xs text-slate-500 truncate max-w-[100px] ml-2" title={projects.find(p => p.id === ticket.projectId)?.name}>
                            {projects.find(p => p.id === ticket.projectId)?.name}
                          </div>
                        )}
                        <div className="text-xs flex items-center gap-1 text-slate-500 ml-auto">
                          <Clock size={12} />
                          {new Date(ticket.updatedAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div className="min-w-[900px]">
          <div className="grid grid-cols-[1fr_120px_120px_150px_150px_150px_110px] gap-4 p-4 border-b border-slate-300 bg-slate-100 text-xs font-bold uppercase tracking-wider text-slate-700" aria-hidden="true">
            <div>Ticket</div>
            <div>Status</div>
            <div>Priority</div>
            <div>Assignee</div>
            <div>Assigner</div>
            <div>Updated</div>
            <div>Actions</div>
          </div>
          
          {filteredTickets.length === 0 ? (
            <div className="text-center py-20">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-slate-200 mb-4">
                <Filter size={24} className="text-slate-600" aria-hidden="true" />
              </div>
              <p className="text-slate-700 font-medium">No tickets found matching your criteria.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200" role="list" aria-label="Tickets list">
              {filteredTickets.map(ticket => (
                <div 
                  key={ticket.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`View ticket: ${ticket.title}. Status: ${ticket.status}. Priority: ${ticket.priority}.`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectTicket(ticket.id);
                    }
                  }}
                  onClick={() => onSelectTicket(ticket.id)}
                  className="grid grid-cols-[1fr_120px_120px_150px_150px_150px_110px] gap-4 p-4 items-center hover:bg-slate-50 focus:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600 transition-colors cursor-pointer group"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="font-medium text-slate-900 truncate group-hover:text-blue-700 transition-colors">{ticket.title}</div>
                      {ticket.isPrivate && <Lock size={14} className="text-slate-400 shrink-0" aria-label="Private ticket" />}
                      {ticket.deletedAt && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded">
                          Deleted
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-600 mt-1 flex items-center gap-2">
                      <span>#{ticket.id}</span>
                      {ticket.projectId && (
                        <>
                          <span className="text-slate-300">•</span>
                          <span className="truncate max-w-[150px]" title={projects.find(p => p.id === ticket.projectId)?.name}>
                            {projects.find(p => p.id === ticket.projectId)?.name}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  
                  <div>
                    <span className={`text-xs px-2.5 py-1 rounded-full border font-bold ${getStatusColor(ticket.status)}`}>
                      {ticket.status}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-1.5 text-sm capitalize font-medium text-slate-800">
                    {getPriorityIcon(ticket.priority)}
                    {ticket.priority}
                  </div>
                  
                  <div className="text-sm text-slate-700" onClick={(e) => e.stopPropagation()}>
                    {currentUser?.role === 'pm' ? (
                      <div className="relative group/assign">
                        <div className="w-full border-2 border-dashed border-blue-300 rounded-md p-1 bg-transparent hover:bg-blue-50 text-slate-700 font-medium transition-colors cursor-pointer min-h-[32px] flex items-center flex-wrap gap-1">
                          {(ticket.assignedDeveloperIds || []).length === 0 ? (
                            <span className="italic text-slate-500 px-1">Unassigned</span>
                          ) : (
                            (ticket.assignedDeveloperIds || []).map(id => {
                              const dev = users.find(u => u.id === id);
                              return dev ? (
                                <span key={id} className="bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded">
                                  {dev.name.split(' ')[0]}
                                </span>
                              ) : null;
                            })
                          )}
                        </div>
                        <div className="absolute left-0 top-full mt-1 w-48 bg-white border border-slate-200 rounded-md shadow-lg z-10 hidden group-hover/assign:block max-h-48 overflow-y-auto">
                          {users
                            .filter(u => u.role === 'developer' && (users.find(c => c.id === ticket.clientId)?.assignedDeveloperIds || []).includes(u.id))
                            .map(dev => {
                              const isAssigned = (ticket.assignedDeveloperIds || []).includes(dev.id);
                              return (
                                <label key={dev.id} className="flex items-center gap-2 px-3 py-2 hover:bg-slate-50 cursor-pointer text-sm">
                                  <input 
                                    type="checkbox" 
                                    checked={isAssigned}
                                    onChange={(e) => {
                                      const currentIds = ticket.assignedDeveloperIds || [];
                                      let newIds;
                                      if (e.target.checked) {
                                        newIds = [...currentIds, dev.id];
                                      } else {
                                        newIds = currentIds.filter(id => id !== dev.id);
                                      }
                                      assignTicket(ticket.id, newIds);
                                    }}
                                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                                  />
                                  <span className="text-slate-700">{dev.name}</span>
                                </label>
                              );
                            })}
                        </div>
                      </div>
                    ) : (
                      <div className="truncate" title={getDisplayName(ticket) as string}>{getDisplayName(ticket)}</div>
                    )}
                  </div>
    
                  <div className="text-sm truncate text-slate-700">
                    {ticket.assignerId 
                      ? users.find(u => u.id === ticket.assignerId)?.name 
                      : <span className="text-slate-500 italic">Self / Unassigned</span>}
                  </div>
                  
                  <div className="text-xs flex items-center gap-1.5 text-slate-600">
                    <Clock size={14} className="text-slate-500" aria-hidden="true" />
                    {new Date(ticket.updatedAt).toLocaleDateString()}
                  </div>

                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    {canManageDeletedTickets && !ticket.deletedAt && (
                      <button
                        type="button"
                        title="Delete ticket"
                        aria-label={`Delete ticket ${ticket.title}`}
                        onClick={async () => {
                          if (window.confirm('Delete this ticket? It can be restored for 48 hours.')) {
                            const deleted = await deleteTicket(ticket.id);
                            if (!deleted) {
                              window.alert('Could not delete this ticket. Please check if the backend was restarted.');
                            }
                          }
                        }}
                        className="p-1.5 rounded-md text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                    {canManageDeletedTickets && ticket.deletedAt && (
                      <>
                        <button
                          type="button"
                          title="Restore ticket"
                          aria-label={`Restore ticket ${ticket.title}`}
                          onClick={async () => {
                            if (window.confirm('Restore this deleted ticket?')) {
                              const restored = await restoreTicket(ticket.id);
                              if (!restored) {
                                window.alert('Could not restore this ticket. Please check if the backend was restarted.');
                              }
                            }
                          }}
                          className="p-1.5 rounded-md text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                        >
                          <RotateCcw size={15} />
                        </button>
                        {currentUser?.role === 'admin' && (
                          <button
                            type="button"
                            title="Delete permanently"
                            aria-label={`Permanently delete ticket ${ticket.title}`}
                            onClick={async () => {
                              if (window.confirm('Permanently delete this ticket? This cannot be undone.')) {
                                const deleted = await permanentlyDeleteTicket(ticket.id);
                                if (!deleted) {
                                  window.alert('Could not permanently delete this ticket. Please check if the backend was restarted.');
                                }
                              }
                            }}
                            className="p-1.5 rounded-md text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                          >
                            <XCircle size={15} />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
};
