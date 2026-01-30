import bcrypt from 'bcryptjs';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'scientific_publication',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

async function setupPasswords() {
  try {
    console.log('Connecting to database...');
    
    const passwordHash = await bcrypt.hash('password', 10);
    
    console.log('Generated hash:', passwordHash);
    
    // Update Admin User
    const [adminResult] = await pool.execute(
      'UPDATE Admin_User SET Password_Hash = ? WHERE Username = ?',
      [passwordHash, 'admin']
    );
    console.log('✓ Admin password updated (rows affected:', adminResult.affectedRows, ')');
    
    // Update Office Users
    const [officeResult] = await pool.execute(
      'UPDATE Office_User SET Password_Hash = ?',
      [passwordHash]
    );
    console.log('✓ Office users passwords updated (rows affected:', officeResult.affectedRows, ')');
    
    console.log('\n✓ Setup complete! You can now login with:');
    console.log('  Admin - username: admin, password: password');
    console.log('  Office - username: office1_user, password: password');
    
    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Setup failed:', error.message);
    await pool.end();
    process.exit(1);
  }
}

setupPasswords();