import express from 'express';
import { User, Project, Ticket, Comment, Activity, Notification } from '../models/Schema.js';

const router = express.Router();

// Users
router.get('/users', async (req, res) => {
  try {
    const users = await User.find();
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/users', async (req, res) => {
  try {
    const user = new User(req.body);
    await user.save();
    res.status(201).json(user);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/users/:userId', async (req, res) => {
  try {
    const user = await User.findOneAndUpdate({ id: req.params.userId }, req.body, { new: true });
    res.json(user);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Projects
router.get('/projects', async (req, res) => {
  try {
    const projects = await Project.find();
    res.json(projects);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/projects', async (req, res) => {
  try {
    const project = new Project(req.body);
    await project.save();
    res.status(201).json(project);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Tickets
router.get('/tickets', async (req, res) => {
  try {
    const tickets = await Ticket.find();
    res.json(tickets);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/tickets', async (req, res) => {
  try {
    const ticket = new Ticket(req.body);
    await ticket.save();
    res.status(201).json(ticket);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.patch('/tickets/:id', async (req, res) => {
  try {
    const ticket = await Ticket.findOneAndUpdate({ id: req.params.id }, req.body, { new: true });
    res.json(ticket);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Comments
router.get('/comments', async (req, res) => {
  try {
    const comments = await Comment.find();
    res.json(comments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/comments', async (req, res) => {
  try {
    const comment = new Comment(req.body);
    await comment.save();
    res.status(201).json(comment);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Activities
router.get('/activities', async (req, res) => {
  try {
    const activities = await Activity.find();
    res.json(activities);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/activities', async (req, res) => {
  try {
    const activity = new Activity(req.body);
    await activity.save();
    res.status(201).json(activity);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Notifications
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
    const notification = await Notification.findOneAndUpdate({ id: req.params.id }, { read: true }, { new: true });
    res.json(notification);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.post('/notifications/read-all', async (req, res) => {
  try {
    await Notification.updateMany({ userId: req.body.userId }, { read: true });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Seed Database
router.post('/seed', async (req, res) => {
  try {
    const { users, projects, tickets, comments, activities } = req.body;
    
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      Ticket.deleteMany({}),
      Comment.deleteMany({}),
      Activity.deleteMany({}),
      Notification.deleteMany({})
    ]);

    await Promise.all([
      User.insertMany(users),
      Project.insertMany(projects),
      Ticket.insertMany(tickets),
      Comment.insertMany(comments),
      Activity.insertMany(activities)
    ]);

    res.json({ message: 'Database seeded successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
