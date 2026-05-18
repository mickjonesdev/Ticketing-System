/**
 * Database seeder — ensures a default admin user exists.
 *
 * Usage:
 *   npm run seed
 *   node seed.js
 *
 * Environment (optional overrides in .env):
 *   ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME
 */

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { User } from './models/Schema.js';

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/ticket-app';
const SALT_ROUNDS = 10;

const DEFAULT_ADMIN = {
  id: 'admin_default',
  name: process.env.ADMIN_NAME || 'System Admin',
  email: process.env.ADMIN_EMAIL || 'admin@ticketing.com',
  password: process.env.ADMIN_PASSWORD || 'password123',
};

export async function seedDefaultAdmin() {
  const existingAdmin = await User.findOne({ role: 'admin' });
  if (existingAdmin) {
    return {
      created: false,
      email: existingAdmin.email,
      message: `Admin already exists: ${existingAdmin.email}`,
    };
  }

  const email = DEFAULT_ADMIN.email.trim();
  const existingEmail = await User.findOne({ email });
  if (existingEmail) {
    return {
      created: false,
      email: existingEmail.email,
      message: `User already exists with email ${email} (role: ${existingEmail.role})`,
    };
  }

  const hashedPassword = await bcrypt.hash(DEFAULT_ADMIN.password, SALT_ROUNDS);

  await User.create({
    id: DEFAULT_ADMIN.id,
    name: DEFAULT_ADMIN.name,
    email,
    password: hashedPassword,
    role: 'admin',
  });

  return {
    created: true,
    email,
    message: 'Default admin created successfully.',
  };
}

async function main() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  const result = await seedDefaultAdmin();

  if (result.created) {
    console.log(`\n✅ ${result.message}`);
    console.log(`   Name:  ${DEFAULT_ADMIN.name}`);
    console.log(`   Email: ${result.email}`);
    console.log('   Password: (see ADMIN_PASSWORD in .env or default password123)\n');
  } else {
    console.log(`\nℹ️  ${result.message}\n`);
  }

  await mongoose.disconnect();
}

const isDirectRun = process.argv[1]?.endsWith('seed.js');
if (isDirectRun) {
  main().catch((err) => {
    console.error('\n❌ Seed failed:', err.message);
    process.exit(1);
  });
}
