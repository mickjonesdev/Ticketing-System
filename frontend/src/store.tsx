import React, { createContext, useContext, useState, ReactNode } from 'react';
import { User, Ticket, Comment, TicketStatus, TicketPriority, Notification, Attachment, TicketActivity, Project } from './types';

interface StoreContextType {
  users: User[];
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  projects: Project[];
  tickets: Ticket[];
  comments: Comment[];
  activities: TicketActivity[];
  notifications: Notification[];
  isLoading: boolean;
  refreshData: () => Promise<void>;
  addProject: (name: string, clientId: string, description?: string) => Promise<void>;
  addTicket: (title: string, description: string, priority: TicketPriority, attachments?: Attachment[], clientId?: string, projectId?: string, assignedDeveloperIds?: string[], isPrivate?: boolean, requesterName?: string) => Promise<void>;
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
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const MOCK_USERS: User[] = [
  { id: 'u0', name: 'System Admin', email: 'admin@ticketing.com', password: 'password123', role: 'admin' },
  { id: 'u1', name: 'Acme Corp (Client)', email: 'client1@acme.com', password: 'password123', role: 'client', assignedPmId: 'u3', assignedDeveloperIds: ['u4', 'u5'] },
  { id: 'u2', name: 'Globex (Client)', email: 'client2@globex.com', password: 'password123', role: 'client', assignedPmId: 'u3', assignedDeveloperIds: ['u5', 'u6'] },
  { id: 'u3', name: 'Alice (PM)', email: 'alice@ticketing.com', password: 'password123', role: 'pm' },
  { id: 'u4', name: 'Bob (Developer)', email: 'bob@ticketing.com', password: 'password123', role: 'developer' },
  { id: 'u5', name: 'Charlie (Developer)', email: 'charlie@ticketing.com', password: 'password123', role: 'developer' },
  { id: 'u6', name: 'Dave (Developer)', email: 'dave@ticketing.com', password: 'password123', role: 'developer' },
  { id: 'u7', name: 'Initech (Client)', email: 'client3@initech.com', password: 'password123', role: 'client', assignedPmId: 'u8', assignedDeveloperIds: ['u4', 'u6'] },
  { id: 'u8', name: 'Eve (PM)', email: 'eve@ticketing.com', password: 'password123', role: 'pm' },
];

const MOCK_PROJECTS: Project[] = [
  { id: 'p1', name: 'Website Redesign', clientId: 'u1', createdAt: new Date(Date.now() - 86400000 * 30).toISOString() },
  { id: 'p2', name: 'Mobile App Development', clientId: 'u1', createdAt: new Date(Date.now() - 86400000 * 15).toISOString() },
  { id: 'p3', name: 'Backend Migration', clientId: 'u2', createdAt: new Date(Date.now() - 86400000 * 45).toISOString() },
  { id: 'p4', name: 'Data Analytics Dashboard', clientId: 'u7', createdAt: new Date(Date.now() - 86400000 * 10).toISOString() },
];

const MOCK_TICKETS: Ticket[] = [
  {
    id: 't1',
    title: 'Cannot access dashboard',
    description: 'When I log in, the dashboard is blank.',
    status: 'open',
    priority: 'high',
    clientId: 'u1',
    projectId: 'p1',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 't2',
    title: 'Update billing information',
    description: 'Need to change the credit card on file.',
    status: 'in-progress',
    priority: 'medium',
    clientId: 'u2',
    projectId: 'p3',
    assignedDeveloperIds: ['u4'],
    assignerId: 'u3',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 43200000).toISOString(),
  },
  {
    id: 't3',
    title: 'API Integration failing',
    description: 'The new REST API endpoint is returning 500 errors when we try to sync our user data. I have attached the error logs.',
    status: 'in-progress',
    priority: 'high',
    clientId: 'u1',
    projectId: 'p2',
    assignedDeveloperIds: ['u5'],
    assignerId: 'u5',
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    attachments: [
      { id: 'a1', name: 'error_logs.txt', type: 'text/plain', data: 'data:text/plain;base64,VGhpcyBpcyBhIG1vY2sgYXR0YWNobWVudCBmaWxlLg==' }
    ]
  },
  {
    id: 't4',
    title: 'Typo on landing page',
    description: 'There is a spelling mistake in the main hero section.',
    status: 'resolved',
    priority: 'low',
    clientId: 'u2',
    projectId: 'p3',
    assignedDeveloperIds: ['u6'],
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
  {
    id: 't5',
    title: 'Need new user roles',
    description: 'Can we add a "Viewer" role that has read-only access to the reports?',
    status: 'open',
    priority: 'medium',
    clientId: 'u7',
    projectId: 'p4',
    createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 1).toISOString(),
  },
  {
    id: 't6',
    title: 'Database backup request',
    description: 'Please provide a full database dump from yesterday. Attached is the approval form.',
    status: 'closed',
    priority: 'high',
    clientId: 'u1',
    projectId: 'p1',
    assignedDeveloperIds: ['u4'],
    createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 9).toISOString(),
    attachments: [
      { id: 'a2', name: 'approval_form.pdf', type: 'application/pdf', data: 'data:text/plain;base64,VGhpcyBpcyBhIG1vY2sgYXR0YWNobWVudCBmaWxlLg==' }
    ]
  },
  {
    id: 't7',
    title: 'SSO Login not working',
    description: 'Users are unable to log in using Okta SSO. It redirects back to the login page.',
    status: 'in-progress',
    priority: 'high',
    clientId: 'u7',
    projectId: 'p4',
    assignedDeveloperIds: ['u6'],
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 43200000).toISOString(),
  },
  {
    id: 't8',
    title: 'Monthly report generation',
    description: 'The automated monthly reports did not generate for last month.',
    status: 'open',
    priority: 'low',
    clientId: 'u2',
    projectId: 'p3',
    createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
  {
    id: 't9',
    title: 'UI looks broken on mobile',
    description: 'The navigation menu overlaps with the content on iPhone 12. See attached screenshot.',
    status: 'resolved',
    priority: 'medium',
    clientId: 'u1',
    projectId: 'p2',
    assignedDeveloperIds: ['u5'],
    createdAt: new Date(Date.now() - 86400000 * 7).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 6).toISOString(),
    attachments: [
      { id: 'a3', name: 'screenshot.png', type: 'image/png', data: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==' }
    ]
  },
  {
    id: 't10',
    title: 'Update SSL certificate',
    description: 'The SSL certificate is expiring next week.',
    status: 'closed',
    priority: 'high',
    clientId: 'u7',
    projectId: 'p4',
    assignedDeveloperIds: ['u4'],
    createdAt: new Date(Date.now() - 86400000 * 15).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 14).toISOString(),
  },
];

const MOCK_COMMENTS: Comment[] = [
  {
    id: 'c1',
    ticketId: 't2',
    authorId: 'u4',
    content: 'I am looking into this now.',
    createdAt: new Date(Date.now() - 43200000).toISOString(),
  },
  {
    id: 'c2',
    ticketId: 't3',
    authorId: 'u5',
    content: 'I checked the logs. It seems to be an issue with the payload format. We are expecting JSON but receiving XML.',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'c3',
    ticketId: 't3',
    authorId: 'u1',
    content: 'Ah, I see. We will update our client to send JSON. Thanks!',
    createdAt: new Date(Date.now() - 86400000 * 1.5).toISOString(),
  },
  {
    id: 'c4',
    ticketId: 't7',
    authorId: 'u6',
    content: 'I have reproduced the issue. It looks like the SAML assertion is missing the email attribute.',
    createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
  },
  {
    id: 'c5',
    ticketId: 't9',
    authorId: 'u5',
    content: 'Fixed the CSS media query. It should be working now.',
    createdAt: new Date(Date.now() - 86400000 * 6).toISOString(),
  }
];

const MOCK_ACTIVITIES: TicketActivity[] = [
  ...MOCK_TICKETS.map(t => ({
    id: `a_create_${t.id}`,
    ticketId: t.id,
    actorId: t.creatorId || t.clientId,
    type: 'creation' as const,
    createdAt: t.createdAt
  })),
  ...MOCK_COMMENTS.map(c => ({
    id: `a_comment_${c.id}`,
    ticketId: c.ticketId,
    actorId: c.authorId,
    type: 'comment' as const,
    content: c.content,
    createdAt: c.createdAt
  }))
];

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const StoreProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const savedUser = sessionStorage.getItem('currentUser');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [projects, setProjects] = useState<Project[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [activities, setActivities] = useState<TicketActivity[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refreshData = async () => {
    try {
      const [uRes, pRes, tRes, cRes, aRes, nRes] = await Promise.all([
        fetch(`${API_URL}/api/users`),
        fetch(`${API_URL}/api/projects`),
        fetch(`${API_URL}/api/tickets`),
        fetch(`${API_URL}/api/comments`),
        fetch(`${API_URL}/api/activities`),
        fetch(`${API_URL}/api/notifications`)
      ]);

      const [u, p, t, c, a, n] = await Promise.all([
        uRes.json(), pRes.json(), tRes.json(), cRes.json(), aRes.json(), nRes.json()
      ]);

      // If database is empty, seed it with mock data
      if (u.length === 0 && t.length === 0) {
        await seedDatabase();
        return; // seedDatabase will trigger refreshData
      }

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

  const seedDatabase = async () => {
    try {
      await fetch(`${API_URL}/api/seed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          users: MOCK_USERS,
          projects: MOCK_PROJECTS,
          tickets: MOCK_TICKETS,
          comments: MOCK_COMMENTS,
          activities: MOCK_ACTIVITIES
        })
      });
      await refreshData();
    } catch (err) {
      console.error('Error seeding database:', err);
    }
  };

  React.useEffect(() => {
    refreshData();
  }, []);

  // Set current user from session storage if exists
  React.useEffect(() => {
    const savedUser = sessionStorage.getItem('currentUser');
    if (savedUser && users.length > 0) {
      const user = users.find(u => u.id === JSON.parse(savedUser).id);
      if (user) setCurrentUser(user);
    }
  }, [users]);

  const handleSetCurrentUser = (user: User | null) => {
    setCurrentUser(user);
    if (user) {
      sessionStorage.setItem('currentUser', JSON.stringify(user));
    } else {
      sessionStorage.removeItem('currentUser');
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

    await fetch(`${API_URL}/api/projects`, {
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
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await fetch(`${API_URL}/api/tickets`, {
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

    await fetch(`${API_URL}/api/activities`, {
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

      await fetch(`${API_URL}/api/activities`, {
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

    await fetch(`${API_URL}/api/tickets/${ticketId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedTicket)
    });

    setTickets(prev => prev.map(t => t.id === ticketId ? { ...t, ...updatedTicket } : t));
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

      await fetch(`${API_URL}/api/activities`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(activity)
      });
      setActivities(prev => [...prev, activity]);
    }

    const update = { assignedDeveloperIds: developerIds, assignerId: currentUser.id, updatedAt: new Date().toISOString() };
    await fetch(`${API_URL}/api/tickets/${ticketId}`, {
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

    await fetch(`${API_URL}/api/comments`, {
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

    await fetch(`${API_URL}/api/activities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(activity)
    });
    setActivities(prev => [...prev, activity]);
  };

  const markNotificationAsRead = async (id: string) => {
    await fetch(`${API_URL}/api/notifications/${id}/read`, { method: 'PATCH' });
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const markAllNotificationsAsRead = async () => {
    if (!currentUser) return;
    await fetch(`${API_URL}/api/notifications/read-all`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser.id })
    });
    setNotifications(prev => prev.map(n => n.userId === currentUser.id ? { ...n, read: true } : n));
  };

  const addUser = async (userData: Omit<User, 'id'>) => {
    if (currentUser?.role !== 'admin') return;
    const newUser: User = { ...userData, id: `u${Date.now()}` };
    await fetch(`${API_URL}/api/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newUser)
    });
    setUsers(prev => [...prev, newUser]);
  };

  const updateUser = async (userId: string, data: Partial<User>) => {
    if (currentUser?.role !== 'admin') return;
    await fetch(`${API_URL}/api/users/${userId}`, {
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

    await fetch(`${API_URL}/api/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newClient)
    });
    for (const poc of newPocs) {
      await fetch(`${API_URL}/api/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(poc)
      });
    }

    setUsers(prev => [...prev, newClient, ...newPocs]);
  };

  const assignPmToClient = async (clientId: string, pmId: string) => {
    if (currentUser?.role !== 'admin') return;
    await fetch(`${API_URL}/api/users/${clientId}`, {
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

    await fetch(`${API_URL}/api/users/${clientId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assignedDeveloperIds: newDevs })
    });

    setUsers(prev => prev.map(u => u.id === clientId ? { ...u, assignedDeveloperIds: newDevs } : u));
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
      updateTicketStatus,
      assignTicket,
      addComment,
      markNotificationAsRead,
      markAllNotificationsAsRead,
      addUser,
      updateUser,
      addClientWithPOCs,
      assignPmToClient,
      assignDeveloperToClient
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
