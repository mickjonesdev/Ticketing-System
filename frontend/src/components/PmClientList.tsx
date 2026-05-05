import React, { useState } from 'react';
import { useStore } from '../store';
import { Users, Shield, Folder, Plus } from 'lucide-react';

export const PmClientList: React.FC = () => {
  const { users, currentUser, assignDeveloperToClient, projects, addProject } = useStore();
  const [newProjectName, setNewProjectName] = useState('');
  const [addingProjectForClient, setAddingProjectForClient] = useState<string | null>(null);
  
  if (!currentUser || currentUser.role !== 'pm') return null;

  const myClients = users.filter(u => u.role === 'client' && u.assignedPmId === currentUser.id);
  const developers = users.filter(u => u.role === 'developer');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">My Clients</h2>
        <p className="text-sm text-slate-600 mt-1">Manage your assigned clients and their developers.</p>
      </div>

      {myClients.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-300 p-8 text-center">
          <Users size={48} className="mx-auto text-slate-300 mb-4" />
          <h3 className="text-lg font-medium text-slate-900 mb-1">No Clients Assigned</h3>
          <p className="text-slate-500">You haven't been assigned to any clients yet.</p>
        </div>
      ) : (
        <div className="grid gap-6">
          {myClients.map(client => (
            <div key={client.id} className="bg-white rounded-xl shadow-sm border border-slate-300 overflow-hidden">
              <div className="p-5 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">{client.name}</h3>
                  <p className="text-sm text-slate-600">{client.email}</p>
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 bg-slate-200 px-2 py-1 rounded-md">
                  Client
                </span>
              </div>
              
              <div className="p-5">
                <h4 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
                  <Folder size={16} className="text-blue-600" />
                  Projects
                </h4>
                
                <div className="mb-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 mb-3">
                    {projects.filter(p => p.clientId === client.id).length === 0 ? (
                      <p className="text-sm text-slate-500 italic col-span-full">No projects created yet.</p>
                    ) : (
                      projects.filter(p => p.clientId === client.id).map(project => (
                        <div key={project.id} className="p-3 rounded-lg border border-slate-200 bg-white">
                          <h5 className="font-medium text-slate-900">{project.name}</h5>
                          {project.description && <p className="text-xs text-slate-500 mt-1">{project.description}</p>}
                        </div>
                      ))
                    )}
                  </div>
                  
                  {addingProjectForClient === client.id ? (
                    <div className="flex items-center gap-2 mt-2">
                      <input
                        type="text"
                        value={newProjectName}
                        onChange={(e) => setNewProjectName(e.target.value)}
                        placeholder="Project Name"
                        className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                        autoFocus
                      />
                      <button
                        onClick={() => {
                          if (newProjectName.trim()) {
                            addProject(newProjectName, client.id);
                            setNewProjectName('');
                            setAddingProjectForClient(null);
                          }
                        }}
                        className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-blue-700"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => {
                          setNewProjectName('');
                          setAddingProjectForClient(null);
                        }}
                        className="text-slate-500 hover:text-slate-700 text-sm font-medium px-2"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setAddingProjectForClient(client.id)}
                      className="flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700"
                    >
                      <Plus size={16} />
                      Add Project
                    </button>
                  )}
                </div>

                <h4 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2 border-t border-slate-100 pt-6">
                  <Shield size={16} className="text-blue-600" />
                  Assigned Developers
                </h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {developers.length === 0 ? (
                    <p className="text-sm text-slate-500 italic col-span-full">No developers available in the system.</p>
                  ) : (
                    developers.map(dev => {
                      const isAssigned = (client.assignedDeveloperIds || []).includes(dev.id);
                      return (
                        <label 
                          key={dev.id} 
                          className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                            isAssigned ? 'border-blue-600 bg-blue-50' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isAssigned}
                            onChange={(e) => assignDeveloperToClient(client.id, dev.id, e.target.checked)}
                            className="rounded border-slate-300 text-blue-600 focus:ring-blue-600 w-4 h-4"
                          />
                          <div className="flex flex-col">
                            <span className={`text-sm font-medium ${isAssigned ? 'text-blue-900' : 'text-slate-700'}`}>
                              {dev.name}
                            </span>
                            <span className="text-xs text-slate-500">{dev.email}</span>
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
