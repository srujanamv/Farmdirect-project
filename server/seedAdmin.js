const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');

dotenv.config();

const seedAdmin = async () => {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    console.error('Error: ADMIN_EMAIL and ADMIN_PASSWORD must be set in your environment (.env file).');
    process.exit(1);
  }

  try {
    await connectDB();

    const normalizedEmail = adminEmail.toLowerCase().trim();
    const existingAdmin = await User.findOne({ email: normalizedEmail });

    if (existingAdmin) {
      existingAdmin.role = 'admin';
      existingAdmin.farmerApprovalStatus = 'approved';
      existingAdmin.isActive = true;
      existingAdmin.password = adminPassword;
      await existingAdmin.save();
      console.log(`Existing admin account updated for ${normalizedEmail}`);
    } else {
      await User.create({
        name: 'FarmDirect Admin',
        email: normalizedEmail,
        password: adminPassword,
        role: 'admin',
        phone: '',
        address: 'FarmDirect Headquarters',
        farmerApprovalStatus: 'approved',
        isActive: true
      });
      console.log(`Default admin account created for ${normalizedEmail}`);
    }

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error(`Admin seed failed: ${error.message}`);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seedAdmin();
