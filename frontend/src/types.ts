export type Role = 'client' | 'client_poc' | 'pm' | 'developer' | 'admin';

export interface Attachment {
  id: string;
  name: string;
  data: string;
  type: string;
}


export interface TicketLink {
  id: string;
  label: string;
  url: string;
  addedBy: string; 
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email?: string;
  password?: string;
  role: Role;
  contactNumber?: string;
  websiteUrl?: string;
  parentClientId?: string;
  assignedPmId?: string;
  assignedDeveloperIds?: string[];
  additionalInfo?: string;
  attachments?: Attachment[];
}

export type TicketStatus = 'open' | 'in-progress' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'medium' | 'high';

export interface Comment {
  id: string;
  ticketId: string;
  authorId: string;
  content: string;
  isInternal?: boolean;
  createdAt: string;
}

export type ActivityType = 'status_change' | 'assignee_change' | 'comment' | 'creation' | 'edit' | 'attachment_added' | 'link_added' | 'delete' | 'restore';

export interface TicketActivity {
  id: string;
  ticketId: string;
  actorId: string;
  type: ActivityType;
  content?: string;
  oldValue?: string;
  newValue?: string;
  isInternal?: boolean;
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  clientId: string;
  createdAt: string;
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  clientId: string;
  projectId?: string;
  creatorId?: string;
  requesterName?: string;
  assignedDeveloperIds?: string[];
  assignerId?: string;
  isPrivate?: boolean;
  createdAt: string;
  updatedAt: string;
  attachments?: Attachment[];
  links?: TicketLink[]; 
  isArchived?: boolean;
  deletedAt?: string;
  deletedBy?: string;
}

export interface Notification {
  id: string;
  userId: string;
  ticketId: string;
  message: string;
  read: boolean;
  createdAt: string;
}
