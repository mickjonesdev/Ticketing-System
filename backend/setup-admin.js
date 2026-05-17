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
const name     = get('--name') || 'System Admin';

if (!email || !password) {
  console.error('\n❌ Uso: node setup-admin.js --email <email> --password <senha> [--name <nome>]\n');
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


  const existingAdmin = await User.findOne({ role: 'admin' });
  if (existingAdmin) {
    console.error(`\n❌ An admin already exists: ${existingAdmin.email}`);
    console.error('   To reset the admin password, use: node reset-admin.js --email <email> --password <new-password>\n');
    await mongoose.disconnect();
    process.exit(1);
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  await User.create({
    id: `admin_${Date.now()}`,
    name,
    email,
    password: hashedPassword,
    role: 'admin',
  });

  console.log('\n✅ Admin created successfully!');
  console.log(`   Name:  ${name}`);
  console.log(`   Email: ${email}`);
  console.log('   Password: (as provided — store it safely)\n');

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error('\n❌ Error:', err.message);
  process.exit(1);
});
