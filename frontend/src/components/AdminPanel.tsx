import React, { useState, useRef } from 'react';
import { useStore } from '../store';
import { Role, Attachment, User } from '../types';
import { UserPlus, Shield, Mail, Lock, User as UserIcon, Phone, Globe, Plus, X, FileText, Upload, Paperclip, Edit2 } from 'lucide-react';

export const AdminPanel: React.FC = () => {
  const { users, addUser, updateUser, addClientWithPOCs, assignPmToClient, projects, addProject } = useStore();
  const [isCreating, setIsCreating] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [newProjectName, setNewProjectName] = useState('');
  const [addingProjectForClient, setAddingProjectForClient] = useState<string | null>(null);
  
  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('client');
  const [contactNumber, setContactNumber] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  
  // Client specific fields
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [assignedPmId, setAssignedPmId] = useState('');
  const [assignedDeveloperIds, setAssignedDeveloperIds] = useState<string[]>([]);
  const [pocs, setPocs] = useState([{ name: '', email: '', password: '', contactNumber: '', additionalInfo: '', attachments: [] as Attachment[] }]);

  const pms = users.filter(u => u.role === 'pm');
  const developers = users.filter(u => u.role === 'developer');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAddPoc = () => setPocs([...pocs, { name: '', email: '', password: '', contactNumber: '', additionalInfo: '', attachments: [] }]);
  const handleRemovePoc = (index: number) => setPocs(pocs.filter((_, i) => i !== index));
  const handlePocChange = (index: number, field: string, value: any) => {
    const newPocs = [...pocs];
    (newPocs[index] as any)[field] = value;
    setPocs(newPocs);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, callback: (attachments: Attachment[]) => void) => {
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
    callback(newAttachments);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password.trim()) return;
    
    if (role === 'client') {
      addClientWithPOCs(
        { name, email, password, role, contactNumber, websiteUrl, additionalInfo, attachments },
        pocs.filter(p => p.name.trim() && p.email.trim() && p.password.trim()),
        assignedPmId
      );
    } else {
      addUser({ name, email, password, role, contactNumber, additionalInfo, attachments });
    }
    
    // Reset form
    setName('');
    setEmail('');
    setPassword('');
    setRole('client');
    setContactNumber('');
    setAdditionalInfo('');
    setAttachments([]);
    setWebsiteUrl('');
    setAssignedPmId('');
    setPocs([{ name: '', email: '', password: '', contactNumber: '', additionalInfo: '', attachments: [] }]);
    setIsCreating(false);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    
    updateUser(editingUser.id, {
      name,
      email,
      contactNumber,
      additionalInfo,
      attachments,
      ...(editingUser.role === 'client' ? { websiteUrl, assignedPmId, assignedDeveloperIds } : {})
    });
    
    setEditingUser(null);
  };

  const openEditModal = (user: User) => {
    setEditingUser(user);
    setName(user.name);
    setEmail(user.email || '');
    setContactNumber(user.contactNumber || '');
    setAdditionalInfo(user.additionalInfo || '');
    setAttachments(user.attachments || []);
    setWebsiteUrl(user.websiteUrl || '');
    setAssignedPmId(user.assignedPmId || '');
    setAssignedDeveloperIds(user.assignedDeveloperIds || []);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">User Management</h2>
          <p className="text-sm text-slate-600 mt-1">Manage clients, project managers, and developers.</p>
        </div>
        {!isCreating && (
          <button
            onClick={() => setIsCreating(true)}
            className="flex items-center gap-2 bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:ring-offset-2 transition-colors shadow-sm"
          >
            <UserPlus size={16} aria-hidden="true" />
            Create User
          </button>
        )}
      </div>

      {isCreating && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-300 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-6 pb-4 border-b border-slate-200">Create New User</h3>
          
          <form onSubmit={handleSubmit} className="space-y-5 max-w-4xl">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="user-role" className="block text-sm font-bold text-slate-800 mb-2">Role</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Shield size={16} className="text-slate-400" aria-hidden="true" />
                  </div>
                  <select
                    id="user-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as Role)}
                    className="w-full border border-slate-300 rounded-lg pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 shadow-sm transition-all bg-white text-slate-900 font-medium appearance-none"
                  >
                    <option value="client">Client (Business)</option>
                    <option value="pm">Project Manager</option>
                    <option value="developer">Developer</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="user-name" className="block text-sm font-bold text-slate-800 mb-2">
                  {role === 'client' ? 'Business Name' : 'Full Name'}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <UserIcon size={16} className="text-slate-400" aria-hidden="true" />
                  </div>
                  <input
                    id="user-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full border border-slate-300 rounded-lg pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 shadow-sm transition-all text-slate-900"
                    placeholder={role === 'client' ? "Acme Corp" : "John Doe"}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="user-email" className="block text-sm font-bold text-slate-800 mb-2">
                  {role === 'client' ? 'Business Email' : 'Email Address'}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail size={16} className="text-slate-400" aria-hidden="true" />
                  </div>
                  <input
                    id="user-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full border border-slate-300 rounded-lg pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 shadow-sm transition-all text-slate-900"
                    placeholder="contact@example.com"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="user-password" className="block text-sm font-bold text-slate-800 mb-2">Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock size={16} className="text-slate-400" aria-hidden="true" />
                  </div>
                  <input
                    id="user-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full border border-slate-300 rounded-lg pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 shadow-sm transition-all text-slate-900"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-number" className="block text-sm font-bold text-slate-800 mb-2">Contact Number</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Phone size={16} className="text-slate-400" aria-hidden="true" />
                  </div>
                  <input
                    id="contact-number"
                    type="tel"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 shadow-sm transition-all text-slate-900"
                    placeholder="+1 (555) 000-0000"
                  />
                </div>
              </div>

              <div className="col-span-1 md:col-span-2">
                <label htmlFor="additional-info" className="block text-sm font-bold text-slate-800 mb-2">Additional Information</label>
                <div className="relative">
                  <div className="absolute top-3 left-3 pointer-events-none">
                    <FileText size={16} className="text-slate-400" aria-hidden="true" />
                  </div>
                  <textarea
                    id="additional-info"
                    value={additionalInfo}
                    onChange={(e) => setAdditionalInfo(e.target.value)}
                    rows={3}
                    className="w-full border border-slate-300 rounded-lg pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 shadow-sm transition-all text-slate-900 resize-none"
                    placeholder="Any extra details, notes, or context..."
                  />
                </div>
              </div>

              <div className="col-span-1 md:col-span-2">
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
                    onChange={(e) => handleFileUpload(e, (newAtts) => setAttachments([...attachments, ...newAtts]))}
                  />
                  <div className="flex flex-wrap gap-2">
                    {attachments.map(att => (
                      <div key={att.id} className="flex items-center gap-1 bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs font-medium border border-blue-200">
                        <Paperclip size={12} />
                        <a href={att.data} download={att.name} className="truncate max-w-[150px] hover:underline" title={att.name}>
                          {att.name}
                        </a>
                        <button type="button" onClick={() => setAttachments(attachments.filter(a => a.id !== att.id))} className="ml-1 hover:text-rose-600">
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {role === 'client' && (
                <>
                  <div>
                    <label htmlFor="website-url" className="block text-sm font-bold text-slate-800 mb-2">Website URL</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Globe size={16} className="text-slate-400" aria-hidden="true" />
                      </div>
                      <input
                        id="website-url"
                        type="url"
                        value={websiteUrl}
                        onChange={(e) => setWebsiteUrl(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 shadow-sm transition-all text-slate-900"
                        placeholder="https://example.com"
                      />
                    </div>
                  </div>

                  <div className="col-span-1 md:col-span-2">
                    <label htmlFor="assigned-pm" className="block text-sm font-bold text-slate-800 mb-2">Assign Project Manager</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Shield size={16} className="text-slate-400" aria-hidden="true" />
                      </div>
                      <select
                        id="assigned-pm"
                        value={assignedPmId}
                        onChange={(e) => setAssignedPmId(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 shadow-sm transition-all bg-white text-slate-900 font-medium appearance-none"
                      >
                        <option value="">Unassigned</option>
                        {pms.map(pm => (
                          <option key={pm.id} value={pm.id}>{pm.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="col-span-1 md:col-span-2 mt-4">
                    <div className="flex justify-between items-center mb-4">
                      <h4 className="font-semibold text-slate-800">Points of Contact</h4>
                      <button 
                        type="button" 
                        onClick={handleAddPoc} 
                        className="text-sm text-blue-700 hover:text-blue-900 font-medium flex items-center gap-1 focus:outline-none focus:ring-2 focus:ring-blue-600 rounded px-2 py-1"
                      >
                        <Plus size={16} aria-hidden="true" /> Add POC
                      </button>
                    </div>
                    
                    <div className="space-y-4">
                      {pocs.map((poc, index) => (
                        <div key={index} className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 border border-slate-200 rounded-lg bg-slate-50 relative">
                          {index > 0 && (
                            <button 
                              type="button" 
                              onClick={() => handleRemovePoc(index)} 
                              className="absolute top-2 right-2 text-slate-400 hover:text-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-600 rounded"
                              aria-label="Remove Point of Contact"
                            >
                              <X size={16} aria-hidden="true" />
                            </button>
                          )}
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">POC Name</label>
                            <input
                              type="text"
                              value={poc.name}
                              onChange={(e) => handlePocChange(index, 'name', e.target.value)}
                              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                              placeholder="Jane Smith"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">POC Email</label>
                            <input
                              type="email"
                              value={poc.email}
                              onChange={(e) => handlePocChange(index, 'email', e.target.value)}
                              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                              placeholder="jane@example.com"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">POC Password</label>
                            <input
                              type="password"
                              value={poc.password}
                              onChange={(e) => handlePocChange(index, 'password', e.target.value)}
                              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                              placeholder="••••••••"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Contact Number</label>
                            <input
                              type="tel"
                              value={poc.contactNumber}
                              onChange={(e) => handlePocChange(index, 'contactNumber', e.target.value)}
                              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                              placeholder="+1 (555) 000-0000"
                            />
                          </div>
                          <div className="md:col-span-2">
                            <label className="block text-xs font-bold text-slate-700 mb-1">Additional Info</label>
                            <textarea
                              value={poc.additionalInfo}
                              onChange={(e) => handlePocChange(index, 'additionalInfo', e.target.value)}
                              rows={2}
                              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
                              placeholder="Notes..."
                            />
                          </div>
                          <div className="md:col-span-3">
                            <label className="block text-xs font-bold text-slate-700 mb-1">Attachments</label>
                            <div className="flex items-center gap-2">
                              <label className="cursor-pointer flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-medium transition-colors border border-slate-300">
                                <Upload size={14} /> Upload
                                <input
                                  type="file"
                                  multiple
                                  className="hidden"
                                  onChange={(e) => handleFileUpload(e, (newAtts) => handlePocChange(index, 'attachments', [...poc.attachments, ...newAtts]))}
                                />
                              </label>
                              <div className="flex flex-wrap gap-1">
                                {poc.attachments.map(att => (
                                  <div key={att.id} className="flex items-center gap-1 bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-[10px] font-medium border border-blue-200">
                                    <Paperclip size={10} />
                                    <a href={att.data} download={att.name} className="truncate max-w-[100px] hover:underline" title={att.name}>
                                      {att.name}
                                    </a>
                                    <button type="button" onClick={() => handlePocChange(index, 'attachments', poc.attachments.filter(a => a.id !== att.id))} className="ml-1 hover:text-rose-600">
                                      <X size={12} />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 mt-6">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="px-5 py-2.5 rounded-lg border border-slate-300 font-medium text-slate-800 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-400 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!name.trim() || !email.trim() || !password.trim()}
                className="px-5 py-2.5 rounded-lg bg-blue-700 text-white font-medium hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:ring-offset-2 transition-colors disabled:opacity-50 shadow-sm"
              >
                Create {role === 'client' ? 'Client' : 'User'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-slate-300 overflow-hidden">
        <div className="grid grid-cols-[1.5fr_1.5fr_1fr_1.5fr_1fr_auto] gap-4 p-4 border-b border-slate-300 bg-slate-100 text-xs font-bold uppercase tracking-wider text-slate-700">
          <div>Name</div>
          <div>Email</div>
          <div>Role</div>
          <div>PM Assignment (Clients)</div>
          <div>Projects (Clients)</div>
          <div>Actions</div>
        </div>
        <div className="divide-y divide-slate-200">
          {users.map(user => (
            <div key={user.id} className="grid grid-cols-[1.5fr_1.5fr_1fr_1.5fr_1fr_auto] gap-4 p-4 items-center hover:bg-slate-50 transition-colors">
              <div className="font-medium text-slate-900">{user.name}</div>
              <div className="text-sm text-slate-600">{user.email}</div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 bg-slate-200 px-2 py-1 rounded-md">
                  {user.role}
                </span>
              </div>
              <div>
                {user.role === 'client' ? (
                  <select
                    value={user.assignedPmId || ''}
                    onChange={(e) => assignPmToClient(user.id, e.target.value)}
                    className="w-full border border-slate-300 rounded-md px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white"
                  >
                    <option value="">Unassigned</option>
                    {pms.map(pm => (
                      <option key={pm.id} value={pm.id}>{pm.name}</option>
                    ))}
                  </select>
                ) : (
                  <span className="text-xs text-slate-400 italic">N/A</span>
                )}
              </div>
              <div>
                {user.role === 'client' ? (
                  <div className="flex flex-col gap-1">
                    {projects.filter(p => p.clientId === user.id).map(p => (
                      <span key={p.id} className="text-xs text-slate-700 bg-slate-100 px-2 py-1 rounded truncate max-w-[150px]" title={p.name}>{p.name}</span>
                    ))}
                    {addingProjectForClient === user.id ? (
                      <div className="flex items-center gap-1 mt-1">
                        <input
                          type="text"
                          value={newProjectName}
                          onChange={(e) => setNewProjectName(e.target.value)}
                          placeholder="Project Name"
                          className="border border-slate-300 rounded px-2 py-1 text-xs w-full focus:outline-none focus:ring-1 focus:ring-blue-600"
                          autoFocus
                        />
                        <button
                          onClick={() => {
                            if (newProjectName.trim()) {
                              addProject(newProjectName, user.id);
                              setNewProjectName('');
                              setAddingProjectForClient(null);
                            }
                          }}
                          className="bg-blue-600 text-white px-2 py-1 rounded text-xs font-medium hover:bg-blue-700"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => {
                            setNewProjectName('');
                            setAddingProjectForClient(null);
                          }}
                          className="text-slate-500 hover:text-slate-700 text-xs px-1"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setAddingProjectForClient(user.id)}
                        className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1 mt-1"
                      >
                        <Plus size={12} /> Add Project
                      </button>
                    )}
                  </div>
                ) : (
                  <span className="text-xs text-slate-400 italic">N/A</span>
                )}
              </div>
              <div>
                <button
                  onClick={() => openEditModal(user)}
                  className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                  aria-label={`Edit ${user.name}`}
                >
                  <Edit2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Edit Modal */}
      {editingUser && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200 flex justify-between items-center sticky top-0 bg-white z-10">
              <h3 className="text-xl font-semibold text-slate-900">Edit User: {editingUser.name}</h3>
              <button onClick={() => setEditingUser(null)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-2">Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-2">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-2">Contact Number</label>
                  <input
                    type="tel"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                {editingUser.role === 'client' && (
                  <>
                    <div>
                      <label className="block text-sm font-bold text-slate-800 mb-2">Website URL</label>
                      <input
                        type="url"
                        value={websiteUrl}
                        onChange={(e) => setWebsiteUrl(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <div className="col-span-1 md:col-span-2">
                      <label className="block text-sm font-bold text-slate-800 mb-2">Assign Developers</label>
                      <div className="grid grid-cols-2 gap-2 border border-slate-300 rounded-lg p-4 max-h-40 overflow-y-auto bg-slate-50">
                        {developers.length === 0 ? (
                          <p className="text-sm text-slate-500 italic col-span-2">No developers available.</p>
                        ) : (
                          developers.map(dev => (
                            <label key={dev.id} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={assignedDeveloperIds.includes(dev.id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setAssignedDeveloperIds([...assignedDeveloperIds, dev.id]);
                                  } else {
                                    setAssignedDeveloperIds(assignedDeveloperIds.filter(id => id !== dev.id));
                                  }
                                }}
                                className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                              />
                              {dev.name}
                            </label>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                )}
                <div className="col-span-1 md:col-span-2">
                  <label className="block text-sm font-bold text-slate-800 mb-2">Additional Information</label>
                  <textarea
                    value={additionalInfo}
                    onChange={(e) => setAdditionalInfo(e.target.value)}
                    rows={3}
                    className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
                  />
                </div>
                <div className="col-span-1 md:col-span-2">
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
                      onChange={(e) => handleFileUpload(e, (newAtts) => setAttachments([...attachments, ...newAtts]))}
                    />
                    <div className="flex flex-wrap gap-2">
                      {attachments.map(att => (
                        <div key={att.id} className="flex items-center gap-1 bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs font-medium border border-blue-200">
                          <Paperclip size={12} />
                          <a href={att.data} download={att.name} className="truncate max-w-[150px] hover:underline" title={att.name}>
                            {att.name}
                          </a>
                          <button type="button" onClick={() => setAttachments(attachments.filter(a => a.id !== att.id))} className="ml-1 hover:text-rose-600">
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-6 border-t border-slate-200 mt-6">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-5 py-2.5 rounded-lg border border-slate-300 font-medium text-slate-800 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-400 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-blue-700 text-white font-medium hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:ring-offset-2 transition-colors shadow-sm"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

