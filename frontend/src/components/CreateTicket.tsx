import React, { useState, useRef, useMemo } from 'react';
import { useStore } from '../store';
import { TicketPriority, Attachment } from '../types';
import { Upload, Paperclip, X } from 'lucide-react';

interface CreateTicketProps {
  onCancel: () => void;
  onSubmit: () => void;
}

export const CreateTicket: React.FC<CreateTicketProps> = ({ onCancel, onSubmit }) => {
  const { addTicket, currentUser, users, projects } = useStore();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [requesterName, setRequesterName] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('medium');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [selectedAssigneeIds, setSelectedAssigneeIds] = useState<string[]>([]);
  const [isPrivate, setIsPrivate] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const availableClients = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'pm') {
      return users.filter(u => u.role === 'client' && u.assignedPmId === currentUser.id);
    }
    if (currentUser.role === 'developer') {
      return users.filter(u => u.role === 'client' && (u.assignedDeveloperIds || []).includes(currentUser.id));
    }
    return [];
  }, [currentUser, users]);

  const availableProjects = useMemo(() => {
    if (!selectedClientId) return [];
    return projects.filter(p => p.clientId === selectedClientId);
  }, [selectedClientId, projects]);

  const availableDevelopers = useMemo(() => {
    if (!selectedClientId) return [];
    const client = users.find(u => u.id === selectedClientId);
    if (!client) return [];
    return users.filter(u => u.role === 'developer' && (client.assignedDeveloperIds || []).includes(u.id));
  }, [selectedClientId, users]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList) return;
    
    const files: File[] = Array.from(fileList);
    const newAttachments: Attachment[] = [];
    
    for (const file of files) {
      const reader = new FileReader();
      const data = await new Promise<string>((resolve) => {
        reader.onload = (e) => resolve(e.target?.result as string);
        reader.readAsDataURL(file);
      });
      newAttachments.push({
        id: `att_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: file.name,
        data,
        type: file.type
      });
    }
    setAttachments([...attachments, ...newAttachments]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    if ((currentUser?.role === 'client' || currentUser?.role === 'client_poc') && !requesterName.trim()) return;
    if ((currentUser?.role === 'pm' || currentUser?.role === 'developer') && !selectedClientId) return;
    
    addTicket(title, description, priority, attachments, selectedClientId, selectedProjectId, selectedAssigneeIds, isPrivate, requesterName);
    onSubmit();
  };

  const isPmOrDev = currentUser?.role === 'pm' || currentUser?.role === 'developer';
  const isClientUser = currentUser?.role === 'client' || currentUser?.role === 'client_poc';

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-sm border border-slate-300 p-8">
      <h2 className="text-2xl font-semibold tracking-tight text-slate-900 mb-6 pb-4 border-b border-slate-200">Create New Ticket</h2>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        {isPmOrDev && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="ticket-client" className="block text-sm font-bold text-slate-800 mb-2">Client</label>
              <select
                id="ticket-client"
                value={selectedClientId}
                onChange={(e) => {
                  setSelectedClientId(e.target.value);
                  setSelectedProjectId(''); // Reset project when client changes
                  setSelectedAssigneeIds([]); // Reset assignees when client changes
                }}
                required
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 shadow-sm transition-all bg-white text-slate-900 font-medium"
              >
                <option value="">Select a Client</option>
                {availableClients.map(client => (
                  <option key={client.id} value={client.id}>{client.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ticket-project" className="block text-sm font-bold text-slate-800 mb-2">Project</label>
              <select
                id="ticket-project"
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                disabled={!selectedClientId}
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 shadow-sm transition-all bg-white text-slate-900 font-medium disabled:opacity-50 disabled:bg-slate-50"
              >
                <option value="">No Project (Optional)</option>
                {availableProjects.map(project => (
                  <option key={project.id} value={project.id}>{project.name}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-bold text-slate-800 mb-2">Assignees</label>
              <div className="border border-slate-300 rounded-lg p-2 bg-white max-h-48 overflow-y-auto">
                {!selectedClientId ? (
                  <div className="p-2 text-sm text-slate-500 italic">Select a client first</div>
                ) : availableDevelopers.length === 0 ? (
                  <div className="p-2 text-sm text-slate-500 italic">No developers available</div>
                ) : (
                  availableDevelopers.map(dev => (
                    <label key={dev.id} className="flex items-center gap-2 px-2 py-1.5 hover:bg-slate-50 rounded cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={selectedAssigneeIds.includes(dev.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedAssigneeIds([...selectedAssigneeIds, dev.id]);
                          } else {
                            setSelectedAssigneeIds(selectedAssigneeIds.filter(id => id !== dev.id));
                          }
                        }}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                      />
                      <span className="text-sm text-slate-700 font-medium">{dev.name}</span>
                    </label>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {isClientUser && (
          <div>
            <label htmlFor="ticket-requester-name" className="block text-sm font-bold text-slate-800 mb-2">Your Name</label>
            <input
              id="ticket-requester-name"
              type="text"
              value={requesterName}
              onChange={(e) => setRequesterName(e.target.value)}
              required
              className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 shadow-sm transition-all text-slate-900"
              placeholder="Name of the person raising this ticket"
            />
          </div>
        )}

        <div>
          <label htmlFor="ticket-title" className="block text-sm font-bold text-slate-800 mb-2">Title</label>
          <input
            id="ticket-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 shadow-sm transition-all text-slate-900"
            placeholder="Brief summary of the issue"
          />
        </div>

        <div>
          <label htmlFor="ticket-desc" className="block text-sm font-bold text-slate-800 mb-2">Description</label>
          <textarea
            id="ticket-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            rows={6}
            className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 shadow-sm transition-all resize-none text-slate-900"
            placeholder="Detailed explanation of the problem..."
          />
        </div>

        <div>
          <label htmlFor="ticket-priority" className="block text-sm font-bold text-slate-800 mb-2">Priority</label>
          <select
            id="ticket-priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as TicketPriority)}
            className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 shadow-sm transition-all bg-white text-slate-900 font-medium"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>

        {isPmOrDev && (
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="ticket-private"
              checked={isPrivate}
              onChange={(e) => setIsPrivate(e.target.checked)}
              className="w-4 h-4 text-blue-600 bg-slate-100 border-slate-300 rounded focus:ring-blue-500 focus:ring-2"
            />
            <label htmlFor="ticket-private" className="text-sm font-medium text-slate-800">
              Make this ticket private (invisible to client)
            </label>
          </div>
        )}

        <div>
          <label className="block text-sm font-bold text-slate-800 mb-2">Attachments</label>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition-colors border border-slate-300"
            >
              <Upload size={16} />
              Upload Files
            </button>
            <input
              type="file"
              multiple
              ref={fileInputRef}
              className="hidden"
              onChange={handleFileUpload}
            />
            <div className="flex flex-wrap gap-2">
              {attachments.map(att => (
                <div key={att.id} className="flex items-center gap-1 bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs font-medium border border-blue-200">
                  <Paperclip size={12} />
                  <span className="truncate max-w-[150px]">{att.name}</span>
                  <button type="button" onClick={() => setAttachments(attachments.filter(a => a.id !== att.id))} className="ml-1 hover:text-rose-600">
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-6 border-t border-slate-200 mt-8">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 rounded-lg border border-slate-300 font-medium text-slate-800 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-400 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!title.trim() || !description.trim() || (isClientUser && !requesterName.trim()) || (isPmOrDev && !selectedClientId)}
            className="px-5 py-2.5 rounded-lg bg-blue-700 text-white font-medium hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:ring-offset-2 transition-colors disabled:opacity-50 shadow-sm"
          >
            Submit Ticket
          </button>
        </div>
      </form>
    </div>
  );
};
