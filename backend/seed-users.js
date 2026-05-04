const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('./models/User');

dotenv.config();

const users = [
  { name: 'Test User',  email: 'testuser@uphold.local',  password: 'TestUser@2026',  role: 'user'  },
  { name: 'Admin User', email: 'admin@uphold.local',     password: 'Admin@2026!',    role: 'admin' },
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  for (const u of users) {
    const hash = await bcrypt.hash(u.password, 10);
    const result = await User.findOneAndUpdate(
      { email: u.email.toLowerCase() },
      { name: u.name, email: u.email.toLowerCase(), password: hash, role: u.role, kycStatus: 'verified' },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    console.log(`upserted ${result.role}: ${result.email}`);
  }
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
