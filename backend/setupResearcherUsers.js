// ============================================================
// Quick Setup Script for Researcher Users
// File: backend/setupResearcherUsers.js
// ============================================================

import bcrypt from 'bcryptjs';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'scientific_publication_db',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

async function setupResearcherUsers() {
  console.log('🚀 Starting Researcher User Setup...\n');

  try {
    // Step 1: Check if Researcher_User table exists
    console.log('📋 Step 1: Checking database tables...');
    
    const [tables] = await pool.execute(
      "SHOW TABLES LIKE 'Researcher_User'"
    );

    if (tables.length === 0) {
      console.log('❌ Researcher_User table does not exist!');
      console.log('Creating table...\n');
      
      await pool.execute(`
        CREATE TABLE Researcher_User (
          User_ID INT PRIMARY KEY AUTO_INCREMENT,
          Username VARCHAR(100) NOT NULL UNIQUE,
          Password_Hash VARCHAR(255) NOT NULL,
          Email VARCHAR(255) NOT NULL UNIQUE,
          Employee_ID INT NOT NULL UNIQUE,
          Is_Active BOOLEAN DEFAULT TRUE,
          Last_Login TIMESTAMP NULL,
          Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          CONSTRAINT fk_researcher_user_employee 
              FOREIGN KEY (Employee_ID) 
              REFERENCES Researcher(Employee_ID)
              ON DELETE CASCADE
              ON UPDATE CASCADE,
          INDEX idx_username (Username),
          INDEX idx_employee_id (Employee_ID),
          INDEX idx_is_active (Is_Active)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
      
      console.log('✅ Researcher_User table created successfully!\n');
    } else {
      console.log('✅ Researcher_User table exists\n');
    }

    // Step 2: Get all researchers
    console.log('📋 Step 2: Finding researchers without login credentials...');
    
    const [researchers] = await pool.execute(`
      SELECT r.Employee_ID, r.Name, ru.User_ID
      FROM Researcher r
      LEFT JOIN Researcher_User ru ON r.Employee_ID = ru.Employee_ID
      WHERE ru.User_ID IS NULL
    `);

    if (researchers.length === 0) {
      console.log('✅ All researchers already have login credentials!\n');
      
      // Show existing researcher credentials
      console.log('📋 Existing Researcher Logins:');
      const [existing] = await pool.execute(`
        SELECT r.Employee_ID, r.Name, ru.Username, ru.Email
        FROM Researcher r
        JOIN Researcher_User ru ON r.Employee_ID = ru.Employee_ID
        ORDER BY r.Employee_ID
      `);
      
      console.table(existing);
      
    } else {
      console.log(`Found ${researchers.length} researcher(s) without login:\n`);

      // Step 3: Create credentials for each researcher
      console.log('📋 Step 3: Creating login credentials...\n');
      
      const passwordHash = await bcrypt.hash('password', 10);
      const createdUsers = [];

      for (const researcher of researchers) {
        const employeeId = researcher.Employee_ID;
        const name = researcher.Name;
        
        // Generate username and email
        const username = `researcher${employeeId}`;
        const email = `${name.toLowerCase().replace(/\s+/g, '.')}@sciencepub.org`;

        try {
          await pool.execute(
            'INSERT INTO Researcher_User (Username, Password_Hash, Email, Employee_ID) VALUES (?, ?, ?, ?)',
            [username, passwordHash, email, employeeId]
          );

          createdUsers.push({
            'Employee ID': employeeId,
            'Name': name,
            'Username': username,
            'Password': 'password',
            'Email': email
          });

          console.log(`✅ Created login for: ${name} (${username})`);
        } catch (error) {
          console.log(`❌ Failed to create login for: ${name}`);
          console.log(`   Error: ${error.message}`);
        }
      }

      console.log('\n' + '='.repeat(80));
      console.log('✅ SETUP COMPLETE!');
      console.log('='.repeat(80) + '\n');

      if (createdUsers.length > 0) {
        console.log('📋 New Researcher Login Credentials:\n');
        console.table(createdUsers);
        
        console.log('\n⚠️  IMPORTANT NOTES:');
        console.log('   - All passwords are set to: password');
        console.log('   - Share these credentials securely with researchers');
        console.log('   - Researchers can login at the Researcher portal');
        console.log('   - Consider implementing password change on first login\n');
      }
    }

    // Step 4: Update Admin and Office users
    console.log('📋 Step 4: Ensuring admin and office user passwords are set...');
    
    await pool.execute(
      'UPDATE Admin_User SET Password_Hash = ? WHERE Username = ?',
      [await bcrypt.hash('password', 10), 'admin']
    );
    
    await pool.execute(
      'UPDATE Office_User SET Password_Hash = ?',
      [await bcrypt.hash('password', 10)]
    );
    
    console.log('✅ Admin and Office passwords updated\n');

    // Step 5: Summary
    console.log('📊 FINAL SUMMARY:');
    console.log('='.repeat(80));
    
    const [summary] = await pool.execute(`
      SELECT 
        (SELECT COUNT(*) FROM Researcher) as total_researchers,
        (SELECT COUNT(*) FROM Researcher_User) as researchers_with_login,
        (SELECT COUNT(*) FROM Admin_User WHERE Is_Active = TRUE) as active_admins,
        (SELECT COUNT(*) FROM Office_User WHERE Is_Active = TRUE) as active_office_users
    `);
    
    const stats = summary[0];
    console.log(`Total Researchers:           ${stats.total_researchers}`);
    console.log(`Researchers with Login:      ${stats.researchers_with_login}`);
    console.log(`Active Admin Users:          ${stats.active_admins}`);
    console.log(`Active Office Users:         ${stats.active_office_users}`);
    console.log('='.repeat(80) + '\n');

    console.log('🎉 All done! You can now:');
    console.log('   1. Start your backend server: npm start');
    console.log('   2. Start your frontend: npm start');
    console.log('   3. Login with any of the credentials shown above\n');

    await pool.end();
    process.exit(0);

  } catch (error) {
    console.error('\n❌ Setup failed:', error.message);
    console.error('\nFull error:', error);
    await pool.end();
    process.exit(1);
  }
}

// Run the setup
setupResearcherUsers();