import React, { useState } from 'react';
import { useStore } from '../store';
import { TicketStatus, User } from '../types';
import { ArrowLeft, Send, User as UserIcon, Clock, Paperclip, History, X, Plus, RefreshCw, MessageSquare, Lock } from 'lucide-react';

interface TicketDetailProps {
  ticketId: string;
  onBack: () => void;
}

export const TicketDetail: React.FC<TicketDetailProps> = ({ ticketId, onBack }) => {
  const { tickets, comments, activities, users, currentUser, updateTicketStatus, assignTicket, addComment, projects } = useStore();
  const [newComment, setNewComment] = useState('');
  const [isInternalComment, setIsInternalComment] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const ticket = tickets.find(t => t.id === ticketId);
  const ticketComments = comments.filter(c => c.ticketId === ticketId && (!c.isInternal || currentUser.role === 'pm' || currentUser.role === 'developer')).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  const ticketActivities = activities.filter(a => a.ticketId === ticketId && (!a.isInternal || currentUser.role === 'pm' || currentUser.role === 'developer')).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  
  if (!ticket || !currentUser) return null;

  const client = users.find(u => u.id === ticket.clientId);
  const creator = users.find(u => u.id === ticket.creatorId);
  const assignees = users.filter(u => (ticket.assignedDeveloperIds || []).includes(u.id));
  
  const getDisplayName = (user?: User) => {
    if (!user) return 'Unknown User';
    if ((currentUser.role === 'client' || currentUser.role === 'client_poc') && user.role === 'developer') {
      const pm = users.find(u => u.id === client?.assignedPmId);
      return pm ? pm.name : 'Support Team';
    }
    return user.name;
  };

  // Only allow assigning developers who are assigned to this client
  const developers = users.filter(u => u.role === 'developer' && (client?.assignedDeveloperIds || []).includes(u.id));

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    updateTicketStatus(ticket.id, e.target.value as TicketStatus);
  };

  const handleAssigneeChange = (devId: string, isChecked: boolean) => {
    const currentIds = ticket.assignedDeveloperIds || [];
    let newIds;
    if (isChecked) {
      newIds = [...currentIds, devId];
    } else {
      newIds = currentIds.filter(id => id !== devId);
    }
    assignTicket(ticket.id, newIds);
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    addComment(ticket.id, newComment, isInternalComment);
    setNewComment('');
    setIsInternalComment(false);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <button 
        onClick={onBack}
        aria-label="Go back to ticket list"
        className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 rounded-lg px-2 py-1 transition-colors mb-6"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to tickets
      </button>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          {/* Ticket Header & Description */}
          <div className="bg-white rounded-2xl border-[6px] border-slate-200 p-6">
            <div className="mb-6">
              <div className="flex items-center gap-3 mb-2">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">{ticket.title}</h2>
                {ticket.isPrivate && (
                  <span className="flex items-center gap-1 bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs font-bold uppercase tracking-wider border border-slate-200">
                    <Lock size={12} />
                    Private
                  </span>
                )}
              </div>
              <div className="flex items-center gap-4 text-sm text-slate-600">
                <span>#{ticket.id}</span>
                <span className="flex items-center gap-1"><Clock size={14} aria-hidden="true" /> {new Date(ticket.createdAt).toLocaleString()}</span>
              </div>
            </div>
            
            <div className="prose prose-sm max-w-none pt-6 border-t border-slate-100 text-slate-800">
              <p className="whitespace-pre-wrap leading-relaxed">{ticket.description}</p>
            </div>

            {ticket.attachments && ticket.attachments.length > 0 && (
              <div className="pt-6 mt-6 border-t border-slate-100">
                <h4 className="text-sm font-bold text-slate-800 mb-3">Attachments</h4>
                <div className="flex flex-wrap gap-2">
                  {ticket.attachments.map(att => (
                    <div key={att.id} className="flex items-center gap-1 bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg text-sm font-medium border border-blue-200">
                      <Paperclip size={14} />
                      <a href={att.data} download={att.name} className="truncate max-w-[200px] hover:underline" title={att.name}>
                        {att.name}
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Comments Section */}
          <div className="bg-white rounded-2xl border-[6px] border-slate-200 p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-6">Activity</h3>
            
            <div className="space-y-6 mb-6" role="log" aria-label="Ticket comments">
              {ticketComments.length === 0 ? (
                <p className="text-sm text-slate-600 italic">No comments yet. Be the first to start the conversation.</p>
              ) : (
                ticketComments.map(comment => {
                  const author = users.find(u => u.id === comment.authorId);
                  const isMe = author?.id === currentUser.id;
                  
                  return (
                    <div key={comment.id} className={`flex gap-4 ${isMe ? 'flex-row-reverse' : ''}`}>
                      <div className="w-8 h-8 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center flex-shrink-0 text-slate-600" aria-hidden="true">
                        <UserIcon size={14} />
                      </div>
                      <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-[85%]`}>
                        <div className="flex items-baseline gap-2 mb-1">
                          <span className="font-medium text-sm text-slate-900">{getDisplayName(author)}</span>
                          <span className="text-xs text-slate-600">{new Date(comment.createdAt).toLocaleString()}</span>
                          {comment.isInternal && (
                            <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 ml-2">
                              <Lock size={10} /> Internal
                            </span>
                          )}
                        </div>
                        <div className={`p-3.5 rounded-2xl text-sm leading-relaxed ${isMe ? 'bg-blue-600 text-white rounded-tr-sm' : 'bg-slate-100 text-slate-900 rounded-tl-sm'} ${comment.isInternal && !isMe ? 'bg-amber-50 text-amber-900 border border-amber-200' : ''} ${comment.isInternal && isMe ? 'bg-amber-600' : ''}`}>
                          {comment.content}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={handleAddComment} className="mt-6 pt-6 border-t border-slate-100">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  aria-label="Type your message"
                  placeholder="Type your message"
                  className="flex-1 border-[4px] border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-400 transition-colors text-slate-900"
                />
                <button 
                  type="submit"
                  disabled={!newComment.trim()}
                  aria-label="Send comment"
                  className="bg-[#7b93e6] text-white px-5 py-2.5 rounded-lg flex items-center justify-center disabled:opacity-50 hover:bg-[#6a82d5] focus:outline-none transition-colors font-medium"
                >
                  <Send size={16} aria-hidden="true" />
                </button>
              </div>
              {(currentUser.role === 'pm' || currentUser.role === 'developer') && (
                <div className="mt-3 flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="internal-comment"
                    checked={isInternalComment}
                    onChange={(e) => setIsInternalComment(e.target.checked)}
                    className="w-4 h-4 text-amber-600 bg-slate-100 border-slate-300 rounded focus:ring-amber-500 focus:ring-2"
                  />
                  <label htmlFor="internal-comment" className="text-sm font-medium text-slate-700 flex items-center gap-1">
                    <Lock size={14} className="text-amber-600" />
                    Make this an internal note (hidden from client)
                  </label>
                </div>
              )}
            </form>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border-[6px] border-slate-200 p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-6">Details</h3>
            
            <div className="space-y-5 text-sm">
              <div>
                <label htmlFor="status-select" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">Status</label>
                {(currentUser.role === 'pm' || currentUser.role === 'developer') ? (
                  <select 
                    id="status-select"
                    value={ticket.status} 
                    onChange={handleStatusChange}
                    className="w-full border-[4px] border-slate-200 rounded-lg p-2.5 bg-white focus:outline-none focus:border-blue-400 text-slate-900 font-medium transition-colors"
                  >
                    <option value="open">Open</option>
                    <option value="in-progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                ) : (
                  <div className="font-medium capitalize text-slate-900 bg-slate-50 px-3 py-2.5 rounded-lg border border-slate-100">{ticket.status}</div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">Priority</label>
                <div className="font-medium capitalize text-slate-900 bg-slate-50 px-3 py-2.5 rounded-lg border border-slate-100">{ticket.priority}</div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">Client</label>
                <div className="font-medium text-slate-900 bg-slate-50 px-3 py-2.5 rounded-lg border border-slate-100">
                  {client?.name}
                  {creator && creator.id !== client?.id && (
                    <span className="text-slate-500 text-sm font-normal block mt-1">via {creator.name}</span>
                  )}
                </div>
              </div>

              {ticket.requesterName && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">Raised By</label>
                  <div className="font-medium text-slate-900 bg-slate-50 px-3 py-2.5 rounded-lg border border-slate-100">
                    {ticket.requesterName}
                  </div>
                </div>
              )}

              {ticket.projectId && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">Project</label>
                  <div className="font-medium text-slate-900 bg-slate-50 px-3 py-2.5 rounded-lg border border-slate-100">
                    {projects.find(p => p.id === ticket.projectId)?.name || 'Unknown Project'}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">Assignees</label>
                {currentUser.role === 'pm' ? (
                  <div className="border-[4px] border-slate-200 rounded-lg p-2 bg-white max-h-48 overflow-y-auto">
                    {developers.length === 0 ? (
                      <div className="p-2 text-sm text-slate-500 italic">No developers available</div>
                    ) : (
                      developers.map(dev => {
                        const isAssigned = (ticket.assignedDeveloperIds || []).includes(dev.id);
                        return (
                          <label key={dev.id} className="flex items-center gap-2 px-2 py-1.5 hover:bg-slate-50 rounded cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={isAssigned}
                              onChange={(e) => handleAssigneeChange(dev.id, e.target.checked)}
                              className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                            />
                            <span className="text-sm text-slate-700 font-medium">{dev.name}</span>
                          </label>
                        );
                      })
                    )}
                  </div>
                ) : (
                  <div className="font-medium text-slate-900 bg-slate-50 px-3 py-2.5 rounded-lg border border-slate-100">
                    {assignees.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {assignees.map(a => (
                          <span key={a.id} className="bg-slate-200 text-slate-800 text-xs px-2 py-1 rounded">
                            {getDisplayName(a)}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-slate-600 italic">Unassigned</span>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100">
                <button 
                  onClick={() => setShowHistory(true)}
                  className="flex items-center justify-center gap-2 w-full bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
                >
                  <History size={16} />
                  View Full History
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showHistory && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[85vh] flex flex-col">
            <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50 rounded-t-2xl">
              <div className="flex items-center gap-3">
                <History className="text-blue-600" size={24} />
                <h3 className="text-xl font-bold text-slate-900">Ticket History</h3>
              </div>
              <button 
                onClick={() => setShowHistory(false)} 
                className="text-slate-500 hover:text-slate-900 hover:bg-slate-200 p-2 rounded-full transition-colors"
                aria-label="Close history modal"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 space-y-8">
              {ticketActivities.length === 0 ? (
                <p className="text-slate-500 text-center py-8">No history available for this ticket.</p>
              ) : (
                <div className="relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-300 before:to-transparent">
                  {ticketActivities.map((activity, index) => {
                    const actor = users.find(u => u.id === activity.actorId);
                    
                    return (
                      <div key={activity.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active mb-8 last:mb-0">
                        <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-slate-200 text-slate-600 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                          {activity.type === 'creation' && <Plus size={16} />}
                          {activity.type === 'status_change' && <RefreshCw size={16} />}
                          {activity.type === 'assignee_change' && <UserIcon size={16} />}
                          {activity.type === 'comment' && <MessageSquare size={16} />}
                        </div>
                        
                        <div className={`w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border ${activity.isInternal ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-white'} shadow-sm`}>
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 text-sm">{getDisplayName(actor)}</span>
                              {activity.isInternal && (
                                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-600 bg-amber-100 px-1.5 py-0.5 rounded border border-amber-200">
                                  <Lock size={10} /> Internal
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-medium text-slate-500">{new Date(activity.createdAt).toLocaleString()}</span>
                          </div>
                          
                          <div className={`text-sm mt-2 ${activity.isInternal ? 'text-amber-900' : 'text-slate-700'}`}>
                            {activity.type === 'creation' && 'Created this ticket'}
                            {activity.type === 'status_change' && (
                              <span>
                                Changed status from <span className={`font-semibold px-1.5 py-0.5 rounded ${activity.isInternal ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-800'}`}>{activity.oldValue}</span> to <span className={`font-semibold px-1.5 py-0.5 rounded ${activity.isInternal ? 'bg-amber-200 text-amber-900' : 'bg-blue-50 text-blue-700'}`}>{activity.newValue}</span>
                              </span>
                            )}
                            {activity.type === 'assignee_change' && (
                              <span>
                                Changed assignee from <span className={`font-semibold px-1.5 py-0.5 rounded ${activity.isInternal ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-800'}`}>{activity.oldValue ? getDisplayName(users.find(u => u.id === activity.oldValue)) : 'Unassigned'}</span> to <span className={`font-semibold px-1.5 py-0.5 rounded ${activity.isInternal ? 'bg-amber-200 text-amber-900' : 'bg-blue-50 text-blue-700'}`}>{activity.newValue ? getDisplayName(users.find(u => u.id === activity.newValue)) : 'Unassigned'}</span>
                              </span>
                            )}
                            {activity.type === 'comment' && (
                              <div className={`mt-2 p-3 rounded-lg text-sm italic border ${activity.isInternal ? 'bg-amber-100/50 text-amber-900 border-amber-200' : 'bg-slate-50 text-slate-800 border-slate-100'}`}>
                                "{activity.content}"
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
