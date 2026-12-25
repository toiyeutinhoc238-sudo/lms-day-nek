// Grants the ADMIN role to an existing account.
// usage: npm run make-admin -- someone@example.com
import mongoose from 'mongoose';

import connectionToDB from '../config/dbConnection.js';
import User from '../models/usermodel.js';
import { normalizeEmail } from '../utils/validate.js';

const email = process.argv[2];
if (!email) {
    console.error('Usage: npm run make-admin -- <email>');
    process.exit(1);
}

await connectionToDB();
const user = await User.findOneAndUpdate(
    { email: normalizeEmail(email) },
    { role: 'ADMIN' },
    { returnDocument: 'after' }
);
console.log(user ? `${user.email} is now an ADMIN` : `No account found for ${email}. Sign up first.`);
await mongoose.disconnect();
process.exit(user ? 0 : 1);
