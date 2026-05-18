import React, { createContext, useContext, useState, ReactNode } from 'react';
import { User, Ticket, Comment, TicketStatus, TicketPriority, Notification, Attachment, TicketActivity, Project, TicketLink } from './types';

interface StoreContextType {
  users: User[];
  currentUser: User | null;
  setCurrentUser: (user: User | null, token?: string) => void;
  projects: Project[];
  tickets: Ticket[];
  comments: Comment[];
  activities: TicketActivity[];
  notifications: Notification[];
  isLoading: boolean;
  refreshData: () => Promise<void>;
  addProject: (name: string, clientId: string, description?: string) => Promise<void>;
  addTicket: (title: string, description: string, priority: TicketPriority, attachments?: Attachment[], clientId?: string, projectId?: string, assignedDeveloperIds?: string[], isPrivate?: boolean, requesterName?: string) => Promise<void>;
  updateTicket: (ticketId: string, title: string, description: string) => Promise<void>;
  addTicketAttachment: (ticketId: string, attachment: Attachment) => Promise<void>;
  addTicketLink: (ticketId: string, label: string, url: string) => Promise<void>;
  deleteTicket: (ticketId: string) => Promise<boolean>;
  restoreTicket: (ticketId: string) => Promise<boolean>;
  permanentlyDeleteTicket: (ticketId: string) => Promise<boolean>;
  updateTicketStatus: (ticketId: string, status: TicketStatus) => Promise<void>;
  assignTicket: (ticketId: string, developerIds: string[]) => Promise<void>;
  addComment: (ticketId: string, content: string, isInternal?: boolean) => Promise<void>;
  markNotificationAsRead: (id: string) => Promise<void>;
  markAllNotificationsAsRead: () => Promise<void>;
  addUser: (user: Omit<User, 'id'>) => Promise<void>;
  updateUser: (userId: string, data: Partial<User>) => Promise<void>;
  addClientWithPOCs: (client: Omit<User, 'id'>, pocs: Omit<User, 'id' | 'parentClientId' | 'role'>[], assignedPmId?: string) => Promise<void>;
  assignPmToClient: (clientId: string, pmId: string) => Promise<void>;
  assignDeveloperToClient: (clientId: string, developerId: string, assign: boolean) => Promise<void>;
  updateGeminiKey: (apiKey: string) => Promise<boolean>;
  getGeminiKeyStatus: () => Promise<{ hasKey: boolean; source: string; updatedAt: string | null }>;
}

const API_URL = import.meta.env.VITE_API_URL || 'https://ticketing.marbu.in';

export const getAuthToken = () => sessionStorage.getItem('authToken');

export const apiFetch = (input: RequestInfo | URL, init: RequestInit = {}) => {
  const token = getAuthToken();
  const headers = new Headers(init.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  return fetch(input, { ...init, headers });
};

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const StoreProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const savedUser = sessionStorage.getItem('currentUser');
    return savedUser && getAuthToken() ? JSON.parse(savedUser) : null;
  });
  const [projects, setProjects] = useState<Project[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [activities, setActivities] = useState<TicketActivity[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refreshData = async () => {
    if (!getAuthToken()) {
      setIsLoading(false);
      return;
    }

    try {
      const [uRes, pRes, tRes, cRes, aRes, nRes] = await Promise.all([
        apiFetch(`${API_URL}/api/users`),
        apiFetch(`${API_URL}/api/projects`),
        apiFetch(`${API_URL}/api/tickets`),
        apiFetch(`${API_URL}/api/comments`),
        apiFetch(`${API_URL}/api/activities`),
        apiFetch(`${API_URL}/api/notifications`)
      ]);

      if (![uRes, pRes, tRes, cRes, aRes, nRes].every(res => res.ok)) {
        throw new Error('Failed to fetch data.');
      }

      const [u, p, t, c, a, n] = await Promise.all([
        uRes.json(), pRes.json(), tRes.json(), cRes.json(), aRes.json(), nRes.json()
      ]);

      setUsers(u);
      setProjects(p);
      setTickets(t);
      setComments(c);
      setActivities(a);
      setNotifications(n);
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    refreshData();
  }, []);

  React.useEffect(() => {
    const savedUser = sessionStorage.getItem('currentUser');
    if (savedUser && getAuthToken() && users.length > 0) {
      const user = users.find(u => u.id === JSON.parse(savedUser).id);
      if (user) setCurrentUser(user);
    }
  }, [users]);

  const handleSetCurrentUser = (user: User | null, token?: string) => {
    setCurrentUser(user);
    if (user) {
      sessionStorage.setItem('currentUser', JSON.stringify(user));
      if (token) {
        sessionStorage.setItem('authToken', token);
        void refreshData();
      }
    } else {
      sessionStorage.removeItem('currentUser');
      sessionStorage.removeItem('authToken');
    }
  };

  const addProject = async (name: string, clientId: string, description?: string) => {
    const newProject: Project = {
      id: `p${Date.now()}`,
      name,
      description,
      clientId,
      createdAt: new Date().toISOString(),
    };

    await apiFetch(`${API_URL}/api/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newProject)
    });
    setProjects(prev => [...prev, newProject]);
  };

  const addTicket = async (title: string, description: string, priority: TicketPriority, attachments?: Attachment[], clientId?: string, projectId?: string, assignedDeveloperIds?: string[], isPrivate?: boolean, requesterName?: string) => {
    if (!currentUser) return;

    let finalClientId = clientId;
    if (currentUser.role === 'client') finalClientId = currentUser.id;
    if (currentUser.role === 'client_poc') finalClientId = currentUser.parentClientId!;

    if (!finalClientId) return;

    const newTicket: Ticket = {
      id: `t${Date.now()}`,
      title,
      description,
      status: 'open',
      priority,
      clientId: finalClientId,
      projectId,
      creatorId: currentUser.id,
      requesterName: requesterName?.trim() || undefined,
      assignedDeveloperIds: assignedDeveloperIds || [],
      assignerId: assignedDeveloperIds && assignedDeveloperIds.length > 0 ? currentUser.id : undefined,
      isPrivate: isPrivate || false,
      attachments,
      links: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await apiFetch(`${API_URL}/api/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newTicket)
    });
    setTickets(prev => [...prev, newTicket]);

    const activity = {
      id: `a${Date.now()}`,
      ticketId: newTicket.id,
      actorId: currentUser.id,
      type: 'creation' as const,
      createdAt: new Date().toISOString()
    };

    await apiFetch(`${API_URL}/api/activities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(activity)
    });
    setActivities(prev => [...prev, activity]);

    if (assignedDeveloperIds && assignedDeveloperIds.length > 0) {
      const newNotifs = assignedDeveloperIds
        .filter(id => id !== currentUser.id)
        .map(id => ({
          id: `n${Date.now()}_${id}`,
          userId: id,
          ticketId: newTicket.id,
          message: `You have been assigned to a new ticket: ${newTicket.title}`,
          read: false,
          createdAt: new Date().toISOString()
        }));

      for (const notif of newNotifs) {
        // In a real app, you'd have a bulk insert or handle this server-side
        // For simplicity, we'll just skip detailed notification persistence in the store call if needed,
        // but let's try to be consistent.
        // Actually, the server should probably handle notifications.
        // But let's stick to the store logic for now.
      }
      setNotifications(prev => [...newNotifs, ...prev]);
    }
  };

  const updateTicket = async (ticketId: string, title: string, description: string) => {
    if (!currentUser) return;
    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket) return;

    const update = {
      title,
      description,
      updatedAt: new Date().toISOString()
    };

    await apiFetch(`${API_URL}/api/tickets/${ticketId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(update)
    });
    setTickets(prev => prev.map(t => t.id === ticketId ? { ...t, ...update } : t));

    const activity = {
      id: `a${Date.now()}`,
      ticketId,
      actorId: currentUser.id,
      type: 'edit' as const,
      oldValue: ticket.title,
      newValue: title,
      createdAt: new Date().toISOString()
    };

    await apiFetch(`${API_URL}/api/activities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(activity)
    });
    setActivities(prev => [...prev, activity]);
  };

  const addTicketAttachment = async (ticketId: string, attachment: Attachment) => {
    if (!currentUser) return;
    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket) return;

    const updatedAttachments = [...(ticket.attachments || []), attachment];
    const update = {
      attachments: updatedAttachments,
      updatedAt: new Date().toISOString()
    };

    await apiFetch(`${API_URL}/api/tickets/${ticketId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(update)
    });
    setTickets(prev => prev.map(t => t.id === ticketId ? { ...t, ...update } : t));

    const activity = {
      id: `a${Date.now()}`,
      ticketId,
      actorId: currentUser.id,
      type: 'attachment_added' as const,
      content: attachment.name,
      createdAt: new Date().toISOString()
    };

    await apiFetch(`${API_URL}/api/activities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(activity)
    });
    setActivities(prev => [...prev, activity]);
  };

  const addTicketLink = async (ticketId: string, label: string, url: string) => {
    if (!currentUser) return;
    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket) return;

    const newLink: TicketLink = {
      id: `l${Date.now()}`,
      label,
      url,
      addedBy: currentUser.id,
      createdAt: new Date().toISOString()
    };

    const updatedLinks = [...(ticket.links || []), newLink];
    const update = {
      links: updatedLinks,
      updatedAt: new Date().toISOString()
    };

    await apiFetch(`${API_URL}/api/tickets/${ticketId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(update)
    });
    setTickets(prev => prev.map(t => t.id === ticketId ? { ...t, ...update } : t));

    const activity = {
      id: `a${Date.now()}`,
      ticketId,
      actorId: currentUser.id,
      type: 'link_added' as const,
      content: `${label} — ${url}`,
      createdAt: new Date().toISOString()
    };

    await apiFetch(`${API_URL}/api/activities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(activity)
    });
    setActivities(prev => [...prev, activity]);
  };

  const updateTicketStatus = async (ticketId: string, status: TicketStatus) => {
    if (!currentUser) return;
    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket) return;

    if (ticket.status !== status) {
      const activity = {
        id: `a${Date.now()}`,
        ticketId,
        actorId: currentUser.id,
        type: 'status_change' as const,
        oldValue: ticket.status,
        newValue: status,
        createdAt: new Date().toISOString()
      };

      await apiFetch(`${API_URL}/api/activities`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(activity)
      });
      setActivities(prev => [...prev, activity]);
    }

    const updatedTicket = {
      status,
      updatedAt: new Date().toISOString(),
      isArchived: (status === 'resolved' || status === 'closed') ? ticket.isArchived : false
    };

    await apiFetch(`${API_URL}/api/tickets/${ticketId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedTicket)
    });

    setTickets(prev => prev.map(t => t.id === ticketId ? { ...t, ...updatedTicket } : t));
  };

  const deleteTicket = async (ticketId: string) => {
    if (!currentUser) return false;
    const res = await apiFetch(`${API_URL}/api/tickets/${ticketId}`, { method: 'DELETE' });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.error('Failed to delete ticket:', err.message || res.statusText);
      return false;
    }
    const deletedTicket = await res.json();
    setTickets(prev => prev.map(t => t.id === ticketId ? deletedTicket : t));
    const activity = {
      id: `a${Date.now()}`,
      ticketId,
      actorId: currentUser.id,
      type: 'delete' as const,
      createdAt: new Date().toISOString()
    };
    await apiFetch(`${API_URL}/api/activities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(activity)
    });
    setActivities(prev => [...prev, activity]);
    await refreshData();
    return true;
  };

  const restoreTicket = async (ticketId: string) => {
    if (!currentUser) return false;
    const res = await apiFetch(`${API_URL}/api/tickets/${ticketId}/restore`, { method: 'POST' });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.error('Failed to restore ticket:', err.message || res.statusText);
      return false;
    }
    const restoredTicket = await res.json();
    setTickets(prev => prev.map(t => t.id === ticketId ? restoredTicket : t));
    const activity = {
      id: `a${Date.now()}`,
      ticketId,
      actorId: currentUser.id,
      type: 'restore' as const,
      createdAt: new Date().toISOString()
    };
    await apiFetch(`${API_URL}/api/activities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(activity)
    });
    setActivities(prev => [...prev, activity]);
    await refreshData();
    return true;
  };

  const permanentlyDeleteTicket = async (ticketId: string) => {
    const res = await apiFetch(`${API_URL}/api/tickets/${ticketId}/permanent`, { method: 'DELETE' });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.error('Failed to permanently delete ticket:', err.message || res.statusText);
      return false;
    }
    setTickets(prev => prev.filter(t => t.id !== ticketId));
    setComments(prev => prev.filter(c => c.ticketId !== ticketId));
    setActivities(prev => prev.filter(a => a.ticketId !== ticketId));
    setNotifications(prev => prev.filter(n => n.ticketId !== ticketId));
    await refreshData();
    return true;
  };

  const assignTicket = async (ticketId: string, developerIds: string[]) => {
    if (!currentUser) return;
    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket) return;

    const oldIds = ticket.assignedDeveloperIds || [];
    const newIds = developerIds || [];
    const isDifferent = oldIds.length !== newIds.length || !oldIds.every(id => newIds.includes(id));

    if (isDifferent) {
      const activity = {
        id: `a${Date.now()}`,
        ticketId,
        actorId: currentUser.id,
        type: 'assignee_change' as const,
        oldValue: oldIds.join(','),
        newValue: newIds.join(','),
        createdAt: new Date().toISOString()
      };

      await apiFetch(`${API_URL}/api/activities`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(activity)
      });
      setActivities(prev => [...prev, activity]);
    }

    const update = { assignedDeveloperIds: developerIds, assignerId: currentUser.id, updatedAt: new Date().toISOString() };
    await apiFetch(`${API_URL}/api/tickets/${ticketId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(update)
    });

    setTickets(prev => prev.map(t => t.id === ticketId ? { ...t, ...update } : t));
  };

  const addComment = async (ticketId: string, content: string, isInternal?: boolean) => {
    if (!currentUser) return;

    const newComment: Comment = {
      id: `c${Date.now()}`,
      ticketId,
      authorId: currentUser.id,
      content,
      isInternal: isInternal || false,
      createdAt: new Date().toISOString(),
    };

    await apiFetch(`${API_URL}/api/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newComment)
    });
    setComments(prev => [...prev, newComment]);

    const activity = {
      id: `a${Date.now()}`,
      ticketId,
      actorId: currentUser.id,
      type: 'comment' as const,
      content,
      isInternal: isInternal || false,
      createdAt: new Date().toISOString()
    };

    await apiFetch(`${API_URL}/api/activities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(activity)
    });
    setActivities(prev => [...prev, activity]);
  };

  const markNotificationAsRead = async (id: string) => {
    await apiFetch(`${API_URL}/api/notifications/${id}/read`, { method: 'PATCH' });
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const markAllNotificationsAsRead = async () => {
    if (!currentUser) return;
    await apiFetch(`${API_URL}/api/notifications/read-all`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser.id })
    });
    setNotifications(prev => prev.map(n => n.userId === currentUser.id ? { ...n, read: true } : n));
  };

  const addUser = async (userData: Omit<User, 'id'>) => {
    if (currentUser?.role !== 'admin') return;
    const newUser: User = { ...userData, id: `u${Date.now()}` };
    await apiFetch(`${API_URL}/api/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newUser)
    });
    setUsers(prev => [...prev, newUser]);
  };

  const updateUser = async (userId: string, data: Partial<User>) => {
    if (currentUser?.role !== 'admin') return;
    await apiFetch(`${API_URL}/api/users/${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, ...data } : u));
  };

  const addClientWithPOCs = async (clientData: Omit<User, 'id'>, pocsData: Omit<User, 'id' | 'parentClientId' | 'role'>[], assignedPmId?: string) => {
    if (currentUser?.role !== 'admin') return;
    const clientId = `u${Date.now()}`;
    const newClient: User = { ...clientData, id: clientId, assignedPmId };

    const newPocs: User[] = pocsData.map((poc, index) => ({
      ...poc,
      id: `u${Date.now()}_${index}`,
      parentClientId: clientId,
      role: 'client_poc'
    }));

    await apiFetch(`${API_URL}/api/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newClient)
    });
    for (const poc of newPocs) {
      await apiFetch(`${API_URL}/api/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(poc)
      });
    }

    setUsers(prev => [...prev, newClient, ...newPocs]);
  };

  const assignPmToClient = async (clientId: string, pmId: string) => {
    if (currentUser?.role !== 'admin') return;
    await apiFetch(`${API_URL}/api/users/${clientId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assignedPmId: pmId })
    });
    setUsers(prev => prev.map(u => u.id === clientId ? { ...u, assignedPmId: pmId } : u));
  };

  const assignDeveloperToClient = async (clientId: string, developerId: string, assign: boolean) => {
    if (currentUser?.role !== 'admin' && currentUser?.role !== 'pm') return;
    const client = users.find(u => u.id === clientId);
    if (!client) return;

    const currentDevs = client.assignedDeveloperIds || [];
    const newDevs = assign
      ? [...new Set([...currentDevs, developerId])]
      : currentDevs.filter(id => id !== developerId);

    await apiFetch(`${API_URL}/api/users/${clientId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assignedDeveloperIds: newDevs })
    });

    setUsers(prev => prev.map(u => u.id === clientId ? { ...u, assignedDeveloperIds: newDevs } : u));
  };

  const updateGeminiKey = async (apiKey: string): Promise<boolean> => {
    if (currentUser?.role !== 'admin') return false;
    try {
      const res = await apiFetch(`${API_URL}/api/config/gemini-key`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey })
      });
      return res.ok;
    } catch {
      return false;
    }
  };

  const getGeminiKeyStatus = async () => {
    try {
      const res = await apiFetch(`${API_URL}/api/config/gemini-key`);
      if (!res.ok) return { hasKey: false, source: 'none', updatedAt: null };
      return await res.json();
    } catch {
      return { hasKey: false, source: 'none', updatedAt: null };
    }
  };

  return (
    <StoreContext.Provider value={{
      users,
      currentUser,
      setCurrentUser: handleSetCurrentUser,
      projects,
      tickets,
      comments,
      activities,
      notifications,
      isLoading,
      refreshData,
      addProject,
      addTicket,
      updateTicket,
      addTicketAttachment,
      addTicketLink,
      deleteTicket,
      restoreTicket,
      permanentlyDeleteTicket,
      updateTicketStatus,
      assignTicket,
      addComment,
      markNotificationAsRead,
      markAllNotificationsAsRead,
      addUser,
      updateUser,
      addClientWithPOCs,
      assignPmToClient,
      assignDeveloperToClient,
      updateGeminiKey,
      getGeminiKeyStatus
    }}>
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (context === undefined) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};
