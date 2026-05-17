/**
 * reset-admin.js — reseta a senha de um admin existente
 *
 * Uso:
 *   node reset-admin.js --email admin@empresa.com --password NovaSenha123
 *
 * Use apenas em emergências quando o admin não consegue logar.
 */

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/ticketing';
const SALT_ROUNDS = 10;

const args = process.argv.slice(2);
const get = (flag) => {
  const i = args.indexOf(flag);
  return i !== -1 ? args[i + 1] : null;
};

const email    = get('--email');
const password = get('--password');

if (!email || !password) {
  console.error('\n❌ Uso: node reset-admin.js --email <email> --password <nova-senha>\n');
  process.exit(1);
}

const UserSchema = new mongoose.Schema({
  id:       { type: String, required: true, unique: true },
  name:     { type: String, required: true },
  email:    { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role:     { type: String, required: true },
}, { timestamps: true });

const User = mongoose.model('User', UserSchema);

async function main() {
  await mongoose.connect(MONGO_URI);
  console.log('✅ Connected to MongoDB');

  const user = await User.findOne({ email, role: 'admin' });
  if (!user) {
    console.error(`\n❌ No admin found with email: ${email}\n`);
    await mongoose.disconnect();
    process.exit(1);
  }

  user.password = await bcrypt.hash(password, SALT_ROUNDS);
  await user.save();

  console.log(`\n✅ Password reset successfully for: ${email}\n`);

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error('\n❌ Error:', err.message);
  process.exit(1);
});
