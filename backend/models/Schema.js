import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, required: true, enum: ['client', 'client_poc', 'pm', 'developer', 'admin'] },
  contactNumber: String,
  websiteUrl: String,
  parentClientId: String,
  assignedPmId: String,
  assignedDeveloperIds: [String],
  additionalInfo: String,
  attachments: [{
    id: String,
    name: String,
    data: String,
    type: String
  }]
}, { timestamps: true });

const ProjectSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  description: String,
  clientId: { type: String, required: true },
  createdAt: { type: String, required: true }
});

const TicketSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  status: { type: String, required: true, enum: ['open', 'in-progress', 'resolved', 'closed'] },
  priority: { type: String, required: true, enum: ['low', 'medium', 'high'] },
  clientId: { type: String, required: true },
  projectId: String,
  creatorId: String,
  requesterName: String,
  assignedDeveloperIds: [String],
  assignerId: String,
  isPrivate: Boolean,
  attachments: [{
    id: String,
    name: String,
    data: String,
    type: String
  }],
  links: [{
    id: String,
    label: String,
    url: String,
    addedBy: String,
    createdAt: String
  }],
  isArchived: Boolean,
  deletedAt: String,
  deletedBy: String,
  updatedAt: { type: String, required: true },
  createdAt: { type: String, required: true }
});

const CommentSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  ticketId: { type: String, required: true },
  authorId: { type: String, required: true },
  content: { type: String, required: true },
  isInternal: { type: Boolean, default: false },
  createdAt: { type: String, required: true }
});

const ActivitySchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  ticketId: { type: String, required: true },
  actorId: { type: String, required: true },
  type: { type: String, required: true },
  content: String,
  oldValue: String,
  newValue: String,
  isInternal: Boolean,
  createdAt: { type: String, required: true }
});

const NotificationSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, required: true },
  ticketId: { type: String, required: true },
  message: { type: String, required: true },
  read: { type: Boolean, default: false },
  createdAt: { type: String, required: true }
});


const AppConfigSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true }, 
  geminiApiKey: { type: String, default: null },        
  updatedAt: { type: String, required: true },
  updatedBy: { type: String, required: true },          
});

export const User = mongoose.model('User', UserSchema);
export const Project = mongoose.model('Project', ProjectSchema);
export const Ticket = mongoose.model('Ticket', TicketSchema);
export const Comment = mongoose.model('Comment', CommentSchema);
export const Activity = mongoose.model('Activity', ActivitySchema);
export const Notification = mongoose.model('Notification', NotificationSchema);
export const AppConfig = mongoose.model('AppConfig', AppConfigSchema);
