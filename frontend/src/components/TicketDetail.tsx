import React, { useState, useRef } from 'react';
import { useStore } from '../store';
import { TicketStatus, User } from '../types';
import {
  ArrowLeft, Send, User as UserIcon, Clock, Paperclip, History,
  X, Plus, RefreshCw, MessageSquare, Lock, Pencil, Check, Upload, Link, ExternalLink, RotateCcw, Trash2
} from 'lucide-react';

interface TicketDetailProps {
  ticketId: string;
  onBack: () => void;
}

export const TicketDetail: React.FC<TicketDetailProps> = ({ ticketId, onBack }) => {
  const {
    tickets, comments, activities, users, currentUser,
    updateTicketStatus, assignTicket, addComment, projects,
    updateTicket, addTicketAttachment, addTicketLink,
    deleteTicket, restoreTicket, permanentlyDeleteTicket
  } = useStore();

  const [newComment, setNewComment] = useState('');
  const [isInternalComment, setIsInternalComment] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');

  const [showLinkForm, setShowLinkForm] = useState(false);
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');

  const attachFileRef = useRef<HTMLInputElement>(null);

  const ticket = tickets.find(t => t.id === ticketId);
  const ticketComments = comments
    .filter(c => c.ticketId === ticketId && (!c.isInternal || currentUser.role === 'pm' || currentUser.role === 'developer'))
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  const ticketActivities = activities
    .filter(a => a.ticketId === ticketId && (!a.isInternal || currentUser.role === 'pm' || currentUser.role === 'developer'))
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  if (!ticket || !currentUser) return null;

  const client = users.find(u => u.id === ticket.clientId);
  const creator = users.find(u => u.id === ticket.creatorId);
  const assignees = users.filter(u => (ticket.assignedDeveloperIds || []).includes(u.id));
  const developers = users.filter(u => u.role === 'developer' && (client?.assignedDeveloperIds || []).includes(u.id));

  const canEdit = !ticket.deletedAt && (currentUser.role === 'pm' || currentUser.role === 'developer');
  const canManageDeletedTickets = currentUser.role === 'admin' || currentUser.role === 'pm';

  const getDisplayName = (user?: User) => {
    if (!user) return 'Unknown User';
    if ((currentUser.role === 'client' || currentUser.role === 'client_poc') && user.role === 'developer') {
      const pm = users.find(u => u.id === client?.assignedPmId);
      return pm ? pm.name : 'Support Team';
    }
    return user.name;
  };

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    updateTicketStatus(ticket.id, e.target.value as TicketStatus);
  };

  const handleAssigneeChange = (devId: string, isChecked: boolean) => {
    const currentIds = ticket.assignedDeveloperIds || [];
    assignTicket(ticket.id, isChecked ? [...currentIds, devId] : currentIds.filter(id => id !== devId));
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    addComment(ticket.id, newComment, isInternalComment);
    setNewComment('');
    setIsInternalComment(false);
  };

  const handleStartEdit = () => {
    setEditTitle(ticket.title);
    setEditDescription(ticket.description);
    setIsEditing(true);
  };

  const handleSaveEdit = async () => {
    if (!editTitle.trim() || !editDescription.trim()) return;
    await updateTicket(ticket.id, editTitle, editDescription);
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
  };

  const handleAttachFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const attachment = {
        id: `att_${Date.now()}`,
        name: file.name,
        data: ev.target?.result as string,
        type: file.type,
      };
      await addTicketAttachment(ticket.id, attachment);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLinkLabel.trim() || !newLinkUrl.trim()) return;
    const url = newLinkUrl.startsWith('http') ? newLinkUrl : `https://${newLinkUrl}`;
    await addTicketLink(ticket.id, newLinkLabel, url);
    setNewLinkLabel('');
    setNewLinkUrl('');
    setShowLinkForm(false);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <button
          onClick={onBack}
          aria-label="Go back to ticket list"
          className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 rounded-lg px-2 py-1 transition-colors"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to tickets
        </button>

        {canManageDeletedTickets && (
          <div className="flex items-center gap-2">
            {!ticket.deletedAt ? (
              <button
                type="button"
                onClick={async () => {
                  if (window.confirm('Delete this ticket? It can be restored for 48 hours.')) {
                    const deleted = await deleteTicket(ticket.id);
                    if (deleted) {
                      onBack();
                    } else {
                      window.alert('Could not delete this ticket. Please check if the backend was restarted.');
                    }
                  }
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 text-sm font-medium text-rose-700 hover:bg-rose-50 transition-colors"
              >
                <Trash2 size={15} /> Delete
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={async () => {
                    if (window.confirm('Restore this deleted ticket?')) {
                      const restored = await restoreTicket(ticket.id);
                      if (!restored) {
                        window.alert('Could not restore this ticket. Please check if the backend was restarted.');
                      }
                    }
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 text-sm font-medium text-emerald-700 hover:bg-emerald-50 transition-colors"
                >
                  <RotateCcw size={15} /> Restore
                </button>
                {currentUser.role === 'admin' && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (window.confirm('Permanently delete this ticket? This cannot be undone.')) {
                        const deleted = await permanentlyDeleteTicket(ticket.id);
                        if (deleted) {
                          onBack();
                        } else {
                          window.alert('Could not permanently delete this ticket. Please check if the backend was restarted.');
                        }
                      }
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 text-sm font-medium text-rose-700 hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 size={15} /> Permanent
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {ticket.deletedAt && (
        <div className="mb-6 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          This ticket was deleted on {new Date(ticket.deletedAt).toLocaleString()} and can be restored within 48 hours.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">

          {/* Ticket Header & Description */}
          <div className="bg-white rounded-2xl border-[6px] border-slate-200 p-6">
            {isEditing ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">Title</label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={e => setEditTitle(e.target.value)}
                    className="w-full border-2 border-blue-400 rounded-lg px-4 py-2.5 text-lg font-bold text-slate-900 focus:outline-none focus:border-blue-600"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">Description</label>
                  <textarea
                    value={editDescription}
                    onChange={e => setEditDescription(e.target.value)}
                    rows={6}
                    className="w-full border-2 border-blue-400 rounded-lg px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 resize-none"
                  />
                </div>
                <div className="flex gap-2 justify-end pt-2 border-t border-slate-100">
                  <button
                    onClick={handleCancelEdit}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <X size={14} /> Cancel
                  </button>
                  <button
                    onClick={handleSaveEdit}
                    disabled={!editTitle.trim() || !editDescription.trim()}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
                  >
                    <Check size={14} /> Save changes
                  </button>
                </div>
              </div>
            ) : (
              <div className="mb-6">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h2 className="text-2xl font-bold tracking-tight text-slate-900">{ticket.title}</h2>
                    {ticket.isPrivate && (
                      <span className="flex items-center gap-1 bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs font-bold uppercase tracking-wider border border-slate-200">
                        <Lock size={12} /> Private
                      </span>
                    )}
                  </div>
                  {canEdit && (
                    <button
                      onClick={handleStartEdit}
                      title="Edit title and description"
                      className="shrink-0 p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    >
                      <Pencil size={16} />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-4 text-sm text-slate-600">
                  <span>#{ticket.id}</span>
                  <span className="flex items-center gap-1">
                    <Clock size={14} aria-hidden="true" /> {new Date(ticket.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>
            )}

            {!isEditing && (
              <div className="prose prose-sm max-w-none pt-6 border-t border-slate-100 text-slate-800">
                <p className="whitespace-pre-wrap leading-relaxed">{ticket.description}</p>
              </div>
            )}

            {/* Anexos existentes */}
            {!isEditing && (
              <div className="pt-6 mt-6 border-t border-slate-100">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-bold text-slate-800">Attachments</h4>
                  {canEdit && (
                    <>
                      <button
                        onClick={() => attachFileRef.current?.click()}
                        className="flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 px-2 py-1 rounded-lg hover:bg-blue-50 transition-colors"
                      >
                        <Upload size={13} /> Attach file
                      </button>
                      <input
                        type="file"
                        ref={attachFileRef}
                        className="hidden"
                        onChange={handleAttachFile}
                      />
                    </>
                  )}
                </div>
                {ticket.attachments && ticket.attachments.length > 0 ? (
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
                ) : (
                  <p className="text-sm text-slate-500 italic">No attachments yet.</p>
                )}
              </div>
            )}

            {/* Links — SharePoint, reuniões, documentação */}
            {!isEditing && (
              <div className="pt-6 mt-6 border-t border-slate-100">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-bold text-slate-800">Links & References</h4>
                  {canEdit && (
                    <button
                      onClick={() => setShowLinkForm(v => !v)}
                      className="flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 px-2 py-1 rounded-lg hover:bg-blue-50 transition-colors"
                    >
                      <Plus size={13} /> Add link
                    </button>
                  )}
                </div>

                {showLinkForm && (
                  <form onSubmit={handleAddLink} className="mb-4 p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                    <input
                      type="text"
                      value={newLinkLabel}
                      onChange={e => setNewLinkLabel(e.target.value)}
                      placeholder="Label (ex: Design Doc, Meeting Recording)"
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                      autoFocus
                    />
                    <input
                      type="text"
                      value={newLinkUrl}
                      onChange={e => setNewLinkUrl(e.target.value)}
                      placeholder="URL (ex: https://sharepoint.com/...)"
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => { setShowLinkForm(false); setNewLinkLabel(''); setNewLinkUrl(''); }}
                        className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={!newLinkLabel.trim() || !newLinkUrl.trim()}
                        className="px-3 py-1.5 text-xs rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50"
                      >
                        Add
                      </button>
                    </div>
                  </form>
                )}

                {ticket.links && ticket.links.length > 0 ? (
                  <div className="space-y-2">
                    {ticket.links.map(link => {
                      const addedBy = users.find(u => u.id === link.addedBy);
                      return (
                        <div key={link.id} className="flex items-center gap-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200 group">
                          <Link size={14} className="text-slate-400 shrink-0" />
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1 truncate"
                          >
                            {link.label}
                            <ExternalLink size={11} className="shrink-0 opacity-60" />
                          </a>
                          <span className="ml-auto text-xs text-slate-400 shrink-0">
                            {addedBy ? getDisplayName(addedBy) : ''}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500 italic">No links yet. Add SharePoint docs, meeting recordings, or references.</p>
                )}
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
                      <div className="w-8 h-8 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center flex-shrink-0 text-slate-600">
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
                        <div className={`p-3.5 rounded-2xl text-sm leading-relaxed
                          ${isMe ? 'bg-blue-600 text-white rounded-tr-sm' : 'bg-slate-100 text-slate-900 rounded-tl-sm'}
                          ${comment.isInternal && !isMe ? 'bg-amber-50 text-amber-900 border border-amber-200' : ''}
                          ${comment.isInternal && isMe ? 'bg-amber-600' : ''}`}>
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
                  onChange={e => setNewComment(e.target.value)}
                  placeholder="Type your message"
                  className="flex-1 border-[4px] border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-400 transition-colors text-slate-900"
                />
                <button
                  type="submit"
                  disabled={!newComment.trim()}
                  className="bg-[#7b93e6] text-white px-5 py-2.5 rounded-lg flex items-center justify-center disabled:opacity-50 hover:bg-[#6a82d5] transition-colors font-medium"
                >
                  <Send size={16} />
                </button>
              </div>
              {(currentUser.role === 'pm' || currentUser.role === 'developer') && (
                <div className="mt-3 flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="internal-comment"
                    checked={isInternalComment}
                    onChange={e => setIsInternalComment(e.target.checked)}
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
                {canEdit ? (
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
                  <div className="font-medium text-slate-900 bg-slate-50 px-3 py-2.5 rounded-lg border border-slate-100">{ticket.requesterName}</div>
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
                {canEdit && currentUser.role === 'pm' ? (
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
                              onChange={e => handleAssigneeChange(dev.id, e.target.checked)}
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

      {/* History Modal */}
      {showHistory && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[85vh] flex flex-col">
            <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50 rounded-t-2xl">
              <div className="flex items-center gap-3">
                <History className="text-blue-600" size={24} />
                <h3 className="text-xl font-bold text-slate-900">Ticket History</h3>
              </div>
              <button onClick={() => setShowHistory(false)} className="text-slate-500 hover:text-slate-900 hover:bg-slate-200 p-2 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1 space-y-8">
              {ticketActivities.length === 0 ? (
                <p className="text-slate-500 text-center py-8">No history available for this ticket.</p>
              ) : (
                <div className="relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-300 before:to-transparent">
                  {ticketActivities.map((activity) => {
                    const actor = users.find(u => u.id === activity.actorId);
                    return (
                      <div key={activity.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active mb-8 last:mb-0">
                        <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-slate-200 text-slate-600 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                          {activity.type === 'creation' && <Plus size={16} />}
                          {activity.type === 'status_change' && <RefreshCw size={16} />}
                          {activity.type === 'assignee_change' && <UserIcon size={16} />}
                          {activity.type === 'comment' && <MessageSquare size={16} />}
                          {activity.type === 'edit' && <Pencil size={16} />}
                          {activity.type === 'attachment_added' && <Paperclip size={16} />}
                          {activity.type === 'link_added' && <Link size={16} />}
                          {activity.type === 'delete' && <Trash2 size={16} />}
                          {activity.type === 'restore' && <RotateCcw size={16} />}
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
                            {activity.type === 'edit' && (
                              <span>Updated title from <span className="font-semibold bg-slate-100 px-1.5 py-0.5 rounded">{activity.oldValue}</span> to <span className="font-semibold bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded">{activity.newValue}</span></span>
                            )}
                            {activity.type === 'attachment_added' && (
                              <span>Attached file: <span className="font-semibold">{activity.content}</span></span>
                            )}
                            {activity.type === 'link_added' && (
                              <span>Added link: <span className="font-semibold">{activity.content}</span></span>
                            )}
                            {activity.type === 'delete' && 'Deleted this ticket'}
                            {activity.type === 'restore' && 'Restored this ticket'}
                            {activity.type === 'status_change' && (
                              <span>Changed status from <span className="font-semibold bg-slate-100 px-1.5 py-0.5 rounded">{activity.oldValue}</span> to <span className="font-semibold bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded">{activity.newValue}</span></span>
                            )}
                            {activity.type === 'assignee_change' && (
                              <span>Changed assignee from <span className="font-semibold bg-slate-100 px-1.5 py-0.5 rounded">{activity.oldValue ? getDisplayName(users.find(u => u.id === activity.oldValue)) : 'Unassigned'}</span> to <span className="font-semibold bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded">{activity.newValue ? getDisplayName(users.find(u => u.id === activity.newValue)) : 'Unassigned'}</span></span>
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
