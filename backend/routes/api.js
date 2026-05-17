import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { User, Project, Ticket, Comment, Activity, Notification, AppConfig } from '../models/Schema.js';
import { GoogleGenAI } from '@google/genai';

const router = express.Router();

const SALT_ROUNDS = 10;
const PUBLIC_PATHS = new Set(['/login', '/health']);

const getJwtSecret = () => process.env.JWT_SECRET || 'change-this-jwt-secret-in-production';
const isBcryptHash = (value) => /^\$2[aby]\$\d{2}\$/.test(value || '');


const getGeminiKey = async () => {
  const config = await AppConfig.findOne({ key: 'app' });
  return config?.geminiApiKey || process.env.GEMINI_API_KEY || null;
};


const isoDateString = z.string().datetime().or(z.string().min(1));
const idString = z.string().trim().min(1);
const roleSchema = z.enum(['client', 'client_poc', 'pm', 'developer', 'admin']);
const ticketStatusSchema = z.enum(['open', 'in-progress', 'resolved', 'closed']);
const ticketPrioritySchema = z.enum(['low', 'medium', 'high']);
const activityTypeSchema = z.enum([
  'status_change', 'assignee_change', 'comment', 'creation',
  'edit', 'attachment_added', 'link_added', 'delete', 'restore'
]);

const attachmentSchema = z.object({
  id: idString,
  name: z.string().trim().min(1),
  data: z.string().min(1),
  type: z.string().trim().min(1)
}).passthrough();

const ticketLinkSchema = z.object({
  id: idString,
  label: z.string().trim().min(1),
  url: z.string().url(),
  addedBy: idString,
  createdAt: isoDateString
}).passthrough();

const userSchema = z.object({
  id: idString,
  name: z.string().trim().min(1),
  email: z.string().trim().email(),
  password: z.string().min(1),
  role: roleSchema,
  contactNumber: z.string().optional(),
  websiteUrl: z.string().optional(),
  parentClientId: z.string().optional(),
  assignedPmId: z.string().optional(),
  assignedDeveloperIds: z.array(idString).optional(),
  additionalInfo: z.string().optional(),
  attachments: z.array(attachmentSchema).optional()
}).passthrough();

const projectSchema = z.object({
  id: idString,
  name: z.string().trim().min(1),
  description: z.string().optional(),
  clientId: idString,
  createdAt: isoDateString
}).passthrough();

const ticketSchema = z.object({
  id: idString,
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  status: ticketStatusSchema,
  priority: ticketPrioritySchema,
  clientId: idString,
  projectId: z.string().optional(),
  creatorId: z.string().optional(),
  requesterName: z.string().optional(),
  assignedDeveloperIds: z.array(idString).optional(),
  assignerId: z.string().optional(),
  isPrivate: z.boolean().optional(),
  attachments: z.array(attachmentSchema).optional(),
  links: z.array(ticketLinkSchema).optional(),
  isArchived: z.boolean().optional(),
  deletedAt: z.string().optional(),
  deletedBy: z.string().optional(),
  createdAt: isoDateString,
  updatedAt: isoDateString
}).passthrough();

const commentSchema = z.object({
  id: idString,
  ticketId: idString,
  authorId: idString,
  content: z.string().trim().min(1),
  isInternal: z.boolean().optional(),
  createdAt: isoDateString
}).passthrough();

const activitySchema = z.object({
  id: idString,
  ticketId: idString,
  actorId: idString,
  type: activityTypeSchema,
  content: z.string().optional(),
  oldValue: z.string().optional(),
  newValue: z.string().optional(),
  isInternal: z.boolean().optional(),
  createdAt: isoDateString
}).passthrough();

const notificationReadAllSchema = z.object({ userId: idString }).passthrough();
const loginSchema = z.object({ email: z.string().trim().email(), password: z.string().min(1) }).passthrough();
const aiSummarySchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  status: z.string().optional(),
  priority: z.string().optional(),
  comments: z.array(z.string()).optional(),
  activities: z.array(z.string()).optional()
}).passthrough();

const updateUserSchema = userSchema.partial().passthrough();
const updateTicketSchema = ticketSchema.partial().passthrough();

const formatZodError = (error) => error.issues.map(issue => ({
  field: issue.path.join('.') || 'body',
  message: issue.message
}));

const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ message: 'Invalid request body.', errors: formatZodError(result.error) });
  }
  req.body = result.data;
  next();
};


export const authenticateToken = (req, res, next) => {
  if (PUBLIC_PATHS.has(req.path)) return next();

  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Authentication token is required.' });
  }

  jwt.verify(token, getJwtSecret(), (err, user) => {
    if (err) return res.status(403).json({ message: 'Invalid or expired authentication token.' });
    req.user = user;
    next();
  });
};


const requireAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required.' });
  }
  next();
};

router.use(authenticateToken);


router.get('/users', async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.post('/users', requireAdmin, validateBody(userSchema), async (req, res) => {
  try {
    const userData = { ...req.body };

    const existing = await User.findOne({ email: userData.email.trim().toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: `The email "${userData.email}" is already registered.` });
    }

    if (userData.password) {
      userData.password = await bcrypt.hash(userData.password, SALT_ROUNDS);
    }
    const user = new User(userData);
    await user.save();
    const userObj = user.toObject();
    delete userObj.password;
    res.status(201).json(userObj);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});


router.put('/users/:userId', requireAdmin, validateBody(updateUserSchema), async (req, res) => {
  try {
    const updateData = { ...req.body };
    if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, SALT_ROUNDS);
    }
    const user = await User.findOneAndUpdate(
      { id: req.params.userId },
      updateData,
      { new: true }
    ).select('-password');
    res.json(user);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});


router.post('/login', validateBody(loginSchema), async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: 'Invalid email or password.' });

    const isMatch = isBcryptHash(user.password)
      ? await bcrypt.compare(password, user.password)
      : password === user.password;

    if (!isMatch) return res.status(401).json({ message: 'Invalid email or password.' });

    // Hash on-the-fly se a senha ainda estava em texto puro
    if (!isBcryptHash(user.password)) {
      user.password = await bcrypt.hash(password, SALT_ROUNDS);
      await user.save();
    }

    const userObj = user.toObject();
    delete userObj.password;

    const token = jwt.sign(
      { id: userObj.id, email: userObj.email, role: userObj.role },
      getJwtSecret(),
      { expiresIn: '8h' }
    );

    res.json({ user: userObj, token });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.get('/projects', async (req, res) => {
  try {
    const projects = await Project.find();
    res.json(projects);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/projects', validateBody(projectSchema), async (req, res) => {
  try {
    const project = new Project(req.body);
    await project.save();
    res.status(201).json(project);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});


router.get('/tickets', async (req, res) => {
  try {
    const tickets = await Ticket.find();
    res.json(tickets);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/tickets', validateBody(ticketSchema), async (req, res) => {
  try {
    const ticket = new Ticket(req.body);
    await ticket.save();
    res.status(201).json(ticket);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.patch('/tickets/:id', validateBody(updateTicketSchema), async (req, res) => {
  try {
    const ticket = await Ticket.findOneAndUpdate({ id: req.params.id }, req.body, { new: true });
    if (!ticket) return res.status(404).json({ message: 'Ticket not found.' });
    res.json(ticket);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/tickets/:id', async (req, res) => {
  try {
    const now = new Date().toISOString();
    const ticket = await Ticket.findOne({ id: req.params.id });
    if (!ticket) return res.status(404).json({ message: 'Ticket not found.' });
    if (ticket.deletedAt) return res.json(ticket);
    ticket.deletedAt = now;
    ticket.deletedBy = req.user?.id;
    ticket.updatedAt = now;
    await ticket.save();
    res.json(ticket);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.post('/tickets/:id/restore', async (req, res) => {
  try {
    const ticket = await Ticket.findOne({ id: req.params.id });
    if (!ticket) return res.status(404).json({ message: 'Ticket not found.' });
    ticket.deletedAt = undefined;
    ticket.deletedBy = undefined;
    ticket.updatedAt = new Date().toISOString();
    await ticket.save();
    res.json(ticket);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/tickets/:id/permanent', async (req, res) => {
  try {
    const result = await Ticket.deleteOne({ id: req.params.id });
    if (result.deletedCount === 0) return res.status(404).json({ message: 'Ticket not found.' });
    await Promise.all([
      Comment.deleteMany({ ticketId: req.params.id }),
      Activity.deleteMany({ ticketId: req.params.id }),
      Notification.deleteMany({ ticketId: req.params.id })
    ]);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});


router.get('/comments', async (req, res) => {
  try {
    const comments = await Comment.find();
    res.json(comments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/comments', validateBody(commentSchema), async (req, res) => {
  try {
    const comment = new Comment(req.body);
    await comment.save();
    res.status(201).json(comment);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});


router.get('/activities', async (req, res) => {
  try {
    const activities = await Activity.find();
    res.json(activities);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/activities', validateBody(activitySchema), async (req, res) => {
  try {
    const activity = new Activity(req.body);
    await activity.save();
    res.status(201).json(activity);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});


router.get('/notifications', async (req, res) => {
  try {
    const notifications = await Notification.find();
    res.json(notifications);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/notifications/:id/read', async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { id: req.params.id }, { read: true }, { new: true }
    );
    res.json(notification);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.post('/notifications/read-all', validateBody(notificationReadAllSchema), async (req, res) => {
  try {
    await Notification.updateMany({ userId: req.body.userId }, { read: true });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.get('/config/gemini-key', requireAdmin, async (req, res) => {
  try {
    const config = await AppConfig.findOne({ key: 'app' });
    res.json({
      hasKey: !!(config?.geminiApiKey || process.env.GEMINI_API_KEY),
      source: config?.geminiApiKey ? 'database' : (process.env.GEMINI_API_KEY ? 'env' : 'none'),
      updatedAt: config?.updatedAt || null,
      updatedBy: config?.updatedBy || null
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/config/gemini-key', requireAdmin, async (req, res) => {
  try {
    const { apiKey } = req.body;
    if (!apiKey || typeof apiKey !== 'string' || apiKey.trim().length < 10) {
      return res.status(400).json({ message: 'A valid API key is required.' });
    }

    await AppConfig.findOneAndUpdate(
      { key: 'app' },
      {
        key: 'app',
        geminiApiKey: apiKey.trim(),
        updatedAt: new Date().toISOString(),
        updatedBy: req.user.id
      },
      { upsert: true, new: true }
    );

    res.json({ success: true, message: 'Gemini API key updated successfully.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.post('/ai/summarize', validateBody(aiSummarySchema), async (req, res) => {
  try {
    const { title, description, status, priority, comments, activities } = req.body;

    const apiKey = await getGeminiKey();
    if (!apiKey) {
      return res.status(500).json({ message: 'Gemini API key is not configured. Please set it in the Admin Panel.' });
    }

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
Please provide a concise summary of the following task/ticket.

Title: ${title}
Description: ${description}
Status: ${status}
Priority: ${priority}

Comments:
${(comments || []).map(c => `- ${c}`).join('\n')}

Activities:
${(activities || []).map(a => `- ${a}`).join('\n')}

Provide a 2-3 sentence summary of the current state of this task, what has been done, and what needs to be done.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    const summary = response.text || 'No summary generated.';
    res.json({ summary });
  } catch (err) {
    console.error('Gemini API error:', err);
    res.status(500).json({ message: 'Failed to generate summary. Check your API key.' });
  }
});

export default router;