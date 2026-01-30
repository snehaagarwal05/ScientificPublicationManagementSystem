// ============================================================
// IMPORTS
// ============================================================
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';

dotenv.config();

// ============================================================
// DATABASE CONNECTION
// ============================================================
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

// ============================================================
// HELPER FUNCTIONS
// ============================================================
const generateUsername = (email) => {
  const username = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
  return username;
};

const generatePassword = () => {
  return crypto.randomBytes(8).toString('hex');
};

//==========================================================
// EMAIL CONFIGURATION - REPLACE THE EXISTING ONE IN server.js
// ============================================================

// Create email transporter
const createEmailTransporter = () => {
  // Gmail configuration
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD
    },
    // Add these options for better reliability
    tls: {
      rejectUnauthorized: false
    }
  });
};

// Email template remains the same
const getWelcomeEmailTemplate = (credentials) => {
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
    .content { background: #f8f9fa; padding: 30px; border: 1px solid #e9ecef; }
    .credentials-box { background: white; border: 2px solid #667eea; border-radius: 8px; padding: 20px; margin: 20px 0; }
    .credential-item { margin: 15px 0; padding: 10px; background: #f1f5f9; border-radius: 5px; }
    .credential-label { font-weight: bold; color: #667eea; display: block; margin-bottom: 5px; }
    .credential-value { font-size: 18px; font-family: 'Courier New', monospace; color: #1e293b; padding: 8px; background: white; border-radius: 4px; }
    .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .button { display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
  </style>
</head>
<body>
  <div class="header">
    <h1>🎉 Welcome to Scientific Publication System</h1>
  </div>
  <div class="content">
    <h2>Hello ${credentials.researcher_name || 'Researcher'},</h2>
    <p>Your account has been created in the Scientific Publication Management System.</p>
    <div class="credentials-box">
      <h3 style="color: #667eea;">🔐 Your Login Credentials</h3>
      <div class="credential-item">
        <span class="credential-label">Username:</span>
        <span class="credential-value">${credentials.username}</span>
      </div>
      <div class="credential-item">
        <span class="credential-label">Password:</span>
        <span class="credential-value">${credentials.password}</span>
      </div>
      <div class="credential-item">
        <span class="credential-label">Employee ID:</span>
        <span class="credential-value">${credentials.employee_id}</span>
      </div>
    </div>
    <div class="warning">
      <strong>⚠️ Important:</strong>
      <ul>
        <li>Change your password after first login</li>
        <li>Do not share your credentials</li>
        <li>Keep this email secure</li>
      </ul>
    </div>
    <center>
      <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/login" class="button">Login to Your Account</a>
    </center>
  </div>
</body>
</html>
  `;
};

// Updated send email function with better error handling
const sendWelcomeEmail = async (recipientEmail, credentials) => {
  try {
    console.log('Attempting to send email to:', recipientEmail);
    
    const transporter = createEmailTransporter();
    
    // Verify transporter configuration
    await transporter.verify();
    console.log('Email transporter verified successfully');
    
    const mailOptions = {
      from: `"Scientific Publication System" <${process.env.EMAIL_USER}>`,
      to: recipientEmail,
      subject: '🔐 Your Research Portal Login Credentials',
      html: getWelcomeEmailTemplate(credentials)
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', info.messageId);
    console.log('Preview URL:', nodemailer.getTestMessageUrl(info));
    
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Detailed email error:', error);
    throw new Error(`Failed to send email: ${error.message}`);
  }
};

//===========================================================
// 4. UPDATED CREATE RESEARCHER WITH EMAIL
// ============================================================
// This REPLACES the existing createResearcher function

export const createResearcherUpdated = async (req, res) => {
  const { name, email, is_editor_chief, office_number, send_email } = req.body;

  if (!name || !email || !office_number) {
    return res.status(400).json({ 
      success: false, 
      message: 'Name, email, and office are required' 
    });
  }

  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();

    const [offices] = await connection.execute(
      'SELECT Office_Number FROM Office WHERE Office_Number = ?',
      [office_number]
    );

    if (offices.length === 0) {
      await connection.rollback();
      return res.status(400).json({ 
        success: false, 
        message: 'Office does not exist' 
      });
    }

    const [existingEmail] = await connection.execute(
      'SELECT Employee_ID FROM Researcher_User WHERE Email = ?',
      [email]
    );

    if (existingEmail.length > 0) {
      await connection.rollback();
      return res.status(400).json({ 
        success: false, 
        message: 'Email already exists' 
      });
    }

    const [result] = await connection.execute(
      'INSERT INTO Researcher (Name, Is_Editor_Chief, Office_Number) VALUES (?, ?, ?)',
      [name, is_editor_chief || false, office_number]
    );

    const employeeId = result.insertId;
    const username = generateUsername(email);
    const password = generatePassword();
    const passwordHash = await bcrypt.hash(password, 10);

    let finalUsername = username;
    let counter = 1;
    while (true) {
      const [existingUser] = await connection.execute(
        'SELECT User_ID FROM Researcher_User WHERE Username = ?',
        [finalUsername]
      );
      if (existingUser.length === 0) break;
      finalUsername = `${username}${counter}`;
      counter++;
    }

    await connection.execute(
      'INSERT INTO Researcher_User (Username, Password_Hash, Email, Employee_ID) VALUES (?, ?, ?, ?)',
      [finalUsername, passwordHash, email, employeeId]
    );

    await connection.commit();

    const credentials = {
      username: finalUsername,
      password: password,
      employee_id: employeeId,
      email: email,
      researcher_name: name
    };

    let emailSent = false;
    let emailError = null;

    if (send_email) {
      try {
        await sendWelcomeEmail(email, credentials);
        emailSent = true;
      } catch (emailErr) {
        emailError = emailErr.message;
      }
    }

    res.status(201).json({ 
      success: true, 
      data: { employee_id: employeeId },
      credentials: credentials,
      email_sent: emailSent,
      email_error: emailError,
      message: emailSent 
        ? 'Researcher created and credentials emailed successfully' 
        : 'Researcher created successfully'
    });
  } catch (error) {
    await connection.rollback();
    console.error('Create researcher error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error creating researcher' 
    });
  } finally {
    connection.release();
  }
};

// ============================================================
// 5. UPDATED RESET PASSWORD WITH EMAIL
// ============================================================
// This REPLACES the existing resetResearcherPassword function

export const resetResearcherPasswordUpdated = async (req, res) => {
  const { employeeId } = req.params;
  const { send_email } = req.body;

  try {
    const [users] = await pool.execute(
      'SELECT ru.*, r.Name as Researcher_Name FROM Researcher_User ru JOIN Researcher r ON ru.Employee_ID = r.Employee_ID WHERE ru.Employee_ID = ?',
      [employeeId]
    );

    if (users.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Researcher login account not found' 
      });
    }

    const user = users[0];
    const newPassword = generatePassword();
    const passwordHash = await bcrypt.hash(newPassword, 10);

    await pool.execute(
      'UPDATE Researcher_User SET Password_Hash = ?, Updated_At = NOW() WHERE Employee_ID = ?',
      [passwordHash, employeeId]
    );

    const credentials = {
      username: user.Username,
      password: newPassword,
      employee_id: employeeId,
      email: user.Email,
      researcher_name: user.Researcher_Name
    };

    let emailSent = false;
    let emailError = null;

    if (send_email) {
      try {
        await sendWelcomeEmail(user.Email, credentials);
        emailSent = true;
      } catch (emailErr) {
        emailError = emailErr.message;
      }
    }

    res.json({ 
      success: true, 
      message: emailSent 
        ? 'Password reset and credentials emailed successfully'
        : 'Password reset successfully',
      credentials: credentials,
      email_sent: emailSent,
      email_error: emailError
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error resetting password' 
    });
  }
};



// ============================================================
// MIDDLEWARE
// ============================================================
export const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ 
      success: false, 
      message: 'Access denied. No token provided.' 
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ 
      success: false, 
      message: 'Invalid or expired token.' 
    });
  }
};

export const authorizeResearcher = (req, res, next) => {
  if (req.user.role !== 'researcher') {
    return res.status(403).json({ 
      success: false, 
      message: 'Access denied. Researcher role required.' 
    });
  }
  req.employeeId = req.user.employee_id;
  next();
};

export const authorizeOffice = (req, res, next) => {
  if (req.user.role !== 'office') {
    return res.status(403).json({ 
      success: false, 
      message: 'Access denied. Office role required.' 
    });
  }
  req.officeNumber = req.user.office_number;
  next();
};

export const authorizeAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ 
      success: false, 
      message: 'Access denied. Admin role required.' 
    });
  }
  next();
};

// ============================================================
// AUTHENTICATION CONTROLLERS
// ============================================================
export const loginResearcher = async (req, res) => {
  const { username, password } = req.body;

  try {
    const [users] = await pool.execute(
      'SELECT ru.*, r.Name FROM Researcher_User ru JOIN Researcher r ON ru.Employee_ID = r.Employee_ID WHERE ru.Username = ? AND ru.Is_Active = TRUE',
      [username]
    );

    if (users.length === 0) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.Password_Hash);

    if (!isMatch) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }

    await pool.execute(
      'UPDATE Researcher_User SET Last_Login = NOW() WHERE User_ID = ?',
      [user.User_ID]
    );

    const token = jwt.sign(
      {
        user_id: user.User_ID,
        username: user.Username,
        employee_id: user.Employee_ID,
        role: 'researcher'
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '24h' }
    );

    res.json({
      success: true,
      token,
      user: {
        user_id: user.User_ID,
        username: user.Username,
        employee_id: user.Employee_ID,
        name: user.Name,
        role: 'researcher'
      }
    });
  } catch (error) {
    console.error('Researcher login error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error during login' 
    });
  }
};

export const loginOfficeUser = async (req, res) => {
  const { username, password } = req.body;

  try {
    const [users] = await pool.execute(
      'SELECT * FROM Office_User WHERE Username = ? AND Is_Active = TRUE',
      [username]
    );

    if (users.length === 0) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.Password_Hash);

    if (!isMatch) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }

    await pool.execute(
      'UPDATE Office_User SET Last_Login = NOW() WHERE User_ID = ?',
      [user.User_ID]
    );

    const token = jwt.sign(
      {
        user_id: user.User_ID,
        username: user.Username,
        office_number: user.Office_Number,
        role: 'office'
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '24h' }
    );

    res.json({
      success: true,
      token,
      user: {
        user_id: user.User_ID,
        username: user.Username,
        full_name: user.Full_Name,
        office_number: user.Office_Number,
        role: 'office'
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error during login' 
    });
  }
};

export const loginAdmin = async (req, res) => {
  const { username, password } = req.body;

  try {
    const [users] = await pool.execute(
      'SELECT * FROM Admin_User WHERE Username = ? AND Is_Active = TRUE',
      [username]
    );

    if (users.length === 0) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.Password_Hash);

    if (!isMatch) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }

    await pool.execute(
      'UPDATE Admin_User SET Last_Login = NOW() WHERE Admin_ID = ?',
      [user.Admin_ID]
    );

    const token = jwt.sign(
      {
        admin_id: user.Admin_ID,
        username: user.Username,
        role: 'admin'
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '24h' }
    );

    res.json({
      success: true,
      token,
      user: {
        admin_id: user.Admin_ID,
        username: user.Username,
        full_name: user.Full_Name,
        role: 'admin'
      }
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error during login' 
    });
  }
};

// ============================================================
// RESEARCHER CONTROLLERS
// ============================================================
export const getResearcherProfile = async (req, res) => {
  try {
    const [profile] = await pool.execute(
      `SELECT r.Employee_ID, r.Name, r.Is_Editor_Chief, r.Office_Number,
              o.Address, o.Phone_Extension
       FROM Researcher r
       JOIN Office o ON r.Office_Number = o.Office_Number
       WHERE r.Employee_ID = ?`,
      [req.employeeId]
    );

    if (profile.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Profile not found' 
      });
    }

    res.json({ success: true, data: profile[0] });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error retrieving profile' 
    });
  }
};

export const updateResearcherProfile = async (req, res) => {
  const { name } = req.body;

  try {
    const [result] = await pool.execute(
      'UPDATE Researcher SET Name = ? WHERE Employee_ID = ?',
      [name, req.employeeId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Profile not found' 
      });
    }

    res.json({ 
      success: true, 
      message: 'Profile updated successfully' 
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating profile' 
    });
  }
};

export const getResearcherStats = async (req, res) => {
  try {
    const [stats] = await pool.execute(
      `SELECT 
        (SELECT COUNT(*) FROM Writes WHERE Researcher_ID = ?) as total_papers,
        (SELECT COUNT(*) FROM Writes WHERE Researcher_ID = ? AND Author_Role = 'Lead') as lead_papers,
        (SELECT COUNT(*) FROM Skilled_in WHERE Researcher_ID = ?) as equipment_skills,
        (SELECT COUNT(*) FROM Journal WHERE Editor_Chief_ID = ?) as journals_edited`,
      [req.employeeId, req.employeeId, req.employeeId, req.employeeId]
    );

    res.json({ success: true, data: stats[0] });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error retrieving stats' 
    });
  }
};

export const getMyPapers = async (req, res) => {
  try {
    const [papers] = await pool.execute(
      `SELECT rp.Paper_ID, rp.Title, rp.Abstract, rp.Publication_Date,
              j.Title as Journal_Title, w.Author_Role as My_Role,
              w.Contribution_Order
       FROM Writes w
       JOIN Research_Paper rp ON w.Paper_ID = rp.Paper_ID
       JOIN Journal j ON rp.Journal_ID = j.Journal_ID
       WHERE w.Researcher_ID = ?
       ORDER BY rp.Publication_Date DESC`,
      [req.employeeId]
    );

    res.json({ success: true, data: papers });
  } catch (error) {
    console.error('Get papers error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error retrieving papers' 
    });
  }
};

export const getPaperCoAuthors = async (req, res) => {
  const { paperId } = req.params;

  try {
    const [access] = await pool.execute(
      'SELECT 1 FROM Writes WHERE Paper_ID = ? AND Researcher_ID = ?',
      [paperId, req.employeeId]
    );

    if (access.length === 0) {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied to this paper' 
      });
    }

    const [coauthors] = await pool.execute(
      `SELECT w.Researcher_ID, r.Name as Researcher_Name, 
              w.Author_Role, w.Contribution_Order
       FROM Writes w
       JOIN Researcher r ON w.Researcher_ID = r.Employee_ID
       WHERE w.Paper_ID = ?
       ORDER BY w.Contribution_Order`,
      [paperId]
    );

    res.json({ success: true, data: coauthors });
  } catch (error) {
    console.error('Get coauthors error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error retrieving co-authors' 
    });
  }
};

export const addCoAuthor = async (req, res) => {
  const { paperId } = req.params;
  const { researcher_id, author_role, contribution_order } = req.body;

  try {
    const [leadCheck] = await pool.execute(
      'SELECT 1 FROM Writes WHERE Paper_ID = ? AND Researcher_ID = ? AND Author_Role = "Lead"',
      [paperId, req.employeeId]
    );

    if (leadCheck.length === 0) {
      return res.status(403).json({ 
        success: false, 
        message: 'Only lead authors can add co-authors' 
      });
    }

    if (!author_role || author_role === 'Lead') {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid author role. Must be Co-Author' 
      });
    }

    const [existing] = await pool.execute(
      'SELECT 1 FROM Writes WHERE Paper_ID = ? AND Researcher_ID = ?',
      [paperId, researcher_id]
    );

    if (existing.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Researcher is already a co-author on this paper' 
      });
    }

    await pool.execute(
      'INSERT INTO Writes (Researcher_ID, Paper_ID, Author_Role, Contribution_Order) VALUES (?, ?, ?, ?)',
      [researcher_id, paperId, author_role, contribution_order || null]
    );

    res.status(201).json({ 
      success: true, 
      message: 'Co-author added successfully' 
    });
  } catch (error) {
    console.error('Add coauthor error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error adding co-author' 
    });
  }
};

export const removeCoAuthor = async (req, res) => {
  const { paperId, researcherId } = req.params;

  try {
    const [leadCheck] = await pool.execute(
      'SELECT 1 FROM Writes WHERE Paper_ID = ? AND Researcher_ID = ? AND Author_Role = "Lead"',
      [paperId, req.employeeId]
    );

    if (leadCheck.length === 0) {
      return res.status(403).json({ 
        success: false, 
        message: 'Only lead authors can remove co-authors' 
      });
    }

    const [roleCheck] = await pool.execute(
      'SELECT Author_Role FROM Writes WHERE Paper_ID = ? AND Researcher_ID = ?',
      [paperId, researcherId]
    );

    if (roleCheck.length > 0 && roleCheck[0].Author_Role === 'Lead') {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot remove lead author' 
      });
    }

    const [result] = await pool.execute(
      'DELETE FROM Writes WHERE Paper_ID = ? AND Researcher_ID = ?',
      [paperId, researcherId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Co-author not found' 
      });
    }

    res.json({ 
      success: true, 
      message: 'Co-author removed successfully' 
    });
  } catch (error) {
    console.error('Remove coauthor error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error removing co-author' 
    });
  }
};

export const updateCoAuthorRole = async (req, res) => {
  const { paperId, researcherId } = req.params;
  const { author_role } = req.body;

  try {
    const [leadCheck] = await pool.execute(
      'SELECT 1 FROM Writes WHERE Paper_ID = ? AND Researcher_ID = ? AND Author_Role = "Lead"',
      [paperId, req.employeeId]
    );

    if (leadCheck.length === 0) {
      return res.status(403).json({ 
        success: false, 
        message: 'Only lead authors can update roles' 
      });
    }

    if (!author_role) {
      return res.status(400).json({ 
        success: false, 
        message: 'Author role is mandatory' 
      });
    }

    if (author_role === 'Lead') {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot change co-author to lead author' 
      });
    }

    const [result] = await pool.execute(
      'UPDATE Writes SET Author_Role = ? WHERE Paper_ID = ? AND Researcher_ID = ?',
      [author_role, paperId, researcherId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Co-author not found' 
      });
    }

    res.json({ 
      success: true, 
      message: 'Role updated successfully' 
    });
  } catch (error) {
    console.error('Update role error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating role' 
    });
  }
};
export const updateMyPaper = async (req, res) => {
  const { paperId } = req.params;
  const { title, abstract } = req.body;

  try {
    // First, verify that this researcher is the lead author of the paper
    const [leadCheck] = await pool.execute(
      'SELECT 1 FROM Writes WHERE Paper_ID = ? AND Researcher_ID = ? AND Author_Role = "Lead"',
      [paperId, req.employeeId]
    );

    if (leadCheck.length === 0) {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied. Only lead authors can update paper details.' 
      });
    }

    // Validate input
    if (!title || !abstract) {
      return res.status(400).json({ 
        success: false, 
        message: 'Title and abstract are required' 
      });
    }

    // Update the paper
    const [result] = await pool.execute(
      'UPDATE Research_Paper SET Title = ?, Abstract = ? WHERE Paper_ID = ?',
      [title, abstract, paperId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Paper not found' 
      });
    }

    res.json({ 
      success: true, 
      message: 'Paper updated successfully' 
    });
  } catch (error) {
    console.error('Update paper error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating paper' 
    });
  }
};
export const getJournalPapers = async (req, res) => {
  const { journalId } = req.params;

  try {
    const [papers] = await pool.execute(
      `SELECT rp.*, r.Name as Lead_Author_Name 
       FROM Research_Paper rp 
       LEFT JOIN Researcher r ON rp.Lead_Author_ID = r.Employee_ID 
       WHERE rp.Journal_ID = ?
       ORDER BY rp.Publication_Date DESC`,
      [journalId]
    );

    res.json({ success: true, data: papers });
  } catch (error) {
    console.error('Get journal papers error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error retrieving journal papers' 
    });
  }
};
export const getMySkills = async (req, res) => {
  try {
    const [skills] = await pool.execute(
      `SELECT si.Equipment_ID, le.Equipment_Name, le.Primary_Calibration,
              si.Proficiency_Level, si.Certified_Date
       FROM Skilled_in si
       JOIN Lab_Equipment le ON si.Equipment_ID = le.Equipment_ID
       WHERE si.Researcher_ID = ?
       ORDER BY le.Equipment_Name`,
      [req.employeeId]
    );

    res.json({ success: true, data: skills });
  } catch (error) {
    console.error('Get skills error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error retrieving skills' 
    });
  }
};

export const addSkill = async (req, res) => {
  const { equipment_id, proficiency_level, certified_date } = req.body;

  try {
    await pool.execute(
      'INSERT INTO Skilled_in (Researcher_ID, Equipment_ID, Proficiency_Level, Certified_Date) VALUES (?, ?, ?, ?)',
      [req.employeeId, equipment_id, proficiency_level || 'Beginner', certified_date || null]
    );

    res.status(201).json({ 
      success: true, 
      message: 'Skill added successfully' 
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ 
        success: false, 
        message: 'Skill already exists' 
      });
    }
    console.error('Add skill error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error adding skill' 
    });
  }
};

export const updateSkill = async (req, res) => {
  const { equipmentId } = req.params;
  const { proficiency_level, certified_date } = req.body;

  try {
    const [result] = await pool.execute(
      'UPDATE Skilled_in SET Proficiency_Level = ?, Certified_Date = ? WHERE Researcher_ID = ? AND Equipment_ID = ?',
      [proficiency_level, certified_date || null, req.employeeId, equipmentId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Skill not found' 
      });
    }

    res.json({ 
      success: true, 
      message: 'Skill updated successfully' 
    });
  } catch (error) {
    console.error('Update skill error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating skill' 
    });
  }
};

export const removeSkill = async (req, res) => {
  const { equipmentId } = req.params;

  try {
    const [result] = await pool.execute(
      'DELETE FROM Skilled_in WHERE Researcher_ID = ? AND Equipment_ID = ?',
      [req.employeeId, equipmentId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Skill not found' 
      });
    }

    res.json({ 
      success: true, 
      message: 'Skill removed successfully' 
    });
  } catch (error) {
    console.error('Remove skill error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error removing skill' 
    });
  }
};

export const getMyJournals = async (req, res) => {
  try {
    const [editedJournals] = await pool.execute(
      `SELECT Journal_ID, Title, Volume_Identifier, Format, Publication_Date
       FROM Journal
       WHERE Editor_Chief_ID = ?
       ORDER BY Publication_Date DESC`,
      [req.employeeId]
    );

    const [publishedJournals] = await pool.execute(
      `SELECT DISTINCT j.Journal_ID, j.Title, j.Volume_Identifier, j.Format, 
              j.Publication_Date, COUNT(DISTINCT rp.Paper_ID) as Paper_Count
       FROM Writes w
       JOIN Research_Paper rp ON w.Paper_ID = rp.Paper_ID
       JOIN Journal j ON rp.Journal_ID = j.Journal_ID
       WHERE w.Researcher_ID = ?
       GROUP BY j.Journal_ID, j.Title, j.Volume_Identifier, j.Format, j.Publication_Date
       ORDER BY j.Publication_Date DESC`,
      [req.employeeId]
    );

    res.json({ 
      success: true, 
      data: {
        edited_journals: editedJournals,
        published_journals: publishedJournals
      }
    });
  } catch (error) {
    console.error('Get journals error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error retrieving journals' 
    });
  }
};

export const getResearchersLookup = async (req, res) => {
  try {
    const [researchers] = await pool.execute(
      'SELECT Employee_ID, Name FROM Researcher ORDER BY Name'
    );
    res.json({ success: true, data: researchers });
  } catch (error) {
    console.error('Get researchers error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error retrieving researchers' 
    });
  }
};

export const getEquipmentLookup = async (req, res) => {
  try {
    const [equipment] = await pool.execute(
      'SELECT Equipment_ID, Equipment_Name, Primary_Calibration FROM Lab_Equipment ORDER BY Equipment_Name'
    );
    res.json({ success: true, data: equipment });
  } catch (error) {
    console.error('Get equipment error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error retrieving equipment' 
    });
  }
};

// ============================================================
// OFFICE CONTROLLERS
// ============================================================
export const getOfficeProfile = async (req, res) => {
  try {
    const [offices] = await pool.execute(
      'CALL sp_get_office_profile(?)',
      [req.officeNumber]
    );

    res.json({
      success: true,
      data: offices[0][0]
    });
  } catch (error) {
    console.error('Get office profile error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error retrieving office profile' 
    });
  }
};

export const getOfficeResearchers = async (req, res) => {
  try {
    const [researchers] = await pool.execute(
      'CALL sp_get_office_researchers(?)',
      [req.officeNumber]
    );

    res.json({
      success: true,
      data: researchers[0]
    });
  } catch (error) {
    console.error('Get researchers error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error retrieving researchers' 
    });
  }
};

export const getResearcherDetail = async (req, res) => {
  const { employeeId } = req.params;

  try {
    const [results] = await pool.execute(
      'CALL sp_get_researcher_detail(?, ?)',
      [employeeId, req.officeNumber]
    );

    res.json({
      success: true,
      data: {
        profile: results[0][0],
        journals: results[1],
        papers: results[2],
        equipment: results[3]
      }
    });
  } catch (error) {
    if (error.sqlMessage && error.sqlMessage.includes('Access Denied')) {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied: Researcher does not belong to your office' 
      });
    }
    console.error('Get researcher detail error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error retrieving researcher details' 
    });
  }
};

// ============================================================
// ADMIN CONTROLLERS
// ============================================================
export const getAllResearchersAdmin = async (req, res) => {
  try {
    const [researchers] = await pool.execute(
      `SELECT r.*, o.Address as Office_Address,
              ru.Username,
              ru.Email,
              CASE WHEN ru.User_ID IS NOT NULL THEN TRUE ELSE FALSE END as Has_Login
       FROM Researcher r 
       LEFT JOIN Office o ON r.Office_Number = o.Office_Number 
       LEFT JOIN Researcher_User ru ON r.Employee_ID = ru.Employee_ID
       ORDER BY r.Name`
    );

    res.json({ success: true, data: researchers });
  } catch (error) {
    console.error('Get all researchers error:', error);
    res.status(500).json({ success: false, message: 'Error retrieving researchers' });
  }
};

export const createResearcher = async (req, res) => {
  const { name, email, is_editor_chief, office_number } = req.body;

  if (!name || !email || !office_number) {
    return res.status(400).json({ 
      success: false, 
      message: 'Name, email, and office are required' 
    });
  }

  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();

    const [offices] = await connection.execute(
      'SELECT Office_Number FROM Office WHERE Office_Number = ?',
      [office_number]
    );

    if (offices.length === 0) {
      await connection.rollback();
      return res.status(400).json({ 
        success: false, 
        message: 'Office does not exist' 
      });
    }

    const [existingEmail] = await connection.execute(
      'SELECT Employee_ID FROM Researcher_User WHERE Email = ?',
      [email]
    );

    if (existingEmail.length > 0) {
      await connection.rollback();
      return res.status(400).json({ 
        success: false, 
        message: 'Email already exists' 
      });
    }

    const [result] = await connection.execute(
      'INSERT INTO Researcher (Name, Is_Editor_Chief, Office_Number) VALUES (?, ?, ?)',
      [name, is_editor_chief || false, office_number]
    );

    const employeeId = result.insertId;

    const username = generateUsername(email);
    const password = generatePassword();
    const passwordHash = await bcrypt.hash(password, 10);

    let finalUsername = username;
    let counter = 1;
    while (true) {
      const [existingUser] = await connection.execute(
        'SELECT User_ID FROM Researcher_User WHERE Username = ?',
        [finalUsername]
      );
      
      if (existingUser.length === 0) break;
      
      finalUsername = `${username}${counter}`;
      counter++;
    }

    await connection.execute(
      'INSERT INTO Researcher_User (Username, Password_Hash, Email, Employee_ID) VALUES (?, ?, ?, ?)',
      [finalUsername, passwordHash, email, employeeId]
    );

    await connection.commit();

    res.status(201).json({ 
      success: true, 
      data: { 
        employee_id: employeeId 
      },
      credentials: {
        username: finalUsername,
        password: password,
        employee_id: employeeId,
        email: email
      },
      message: 'Researcher created successfully with login credentials' 
    });
  } catch (error) {
    await connection.rollback();
    console.error('Create researcher error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error creating researcher' 
    });
  } finally {
    connection.release();
  }
};

export const updateResearcherAdmin = async (req, res) => {
  const { employeeId } = req.params;
  const { name, email, is_editor_chief, office_number } = req.body;

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.execute(
      'UPDATE Researcher SET Name = ?, Is_Editor_Chief = ?, Office_Number = ? WHERE Employee_ID = ?',
      [name, is_editor_chief, office_number, employeeId]
    );

    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ 
        success: false, 
        message: 'Researcher not found' 
      });
    }

    if (email) {
      const [existingEmail] = await connection.execute(
        'SELECT Employee_ID FROM Researcher_User WHERE Email = ? AND Employee_ID != ?',
        [email, employeeId]
      );

      if (existingEmail.length > 0) {
        await connection.rollback();
        return res.status(400).json({ 
          success: false, 
          message: 'Email already exists for another researcher' 
        });
      }

      await connection.execute(
        'UPDATE Researcher_User SET Email = ? WHERE Employee_ID = ?',
        [email, employeeId]
      );
    }

    await connection.commit();

    res.json({ 
      success: true, 
      message: 'Researcher updated successfully' 
    });
  } catch (error) {
    await connection.rollback();
    console.error('Update researcher error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating researcher' 
    });
  } finally {
    connection.release();
  }
};

export const deleteResearcherAdmin = async (req, res) => {
  const { employeeId } = req.params;

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    await connection.execute(
      'DELETE FROM Researcher_User WHERE Employee_ID = ?',
      [employeeId]
    );

    const [result] = await connection.execute(
      'DELETE FROM Researcher WHERE Employee_ID = ?',
      [employeeId]
    );

    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ 
        success: false, 
        message: 'Researcher not found' 
      });
    }

    await connection.commit();

    res.json({ 
      success: true, 
      message: 'Researcher and login credentials deleted successfully' 
    });
  } catch (error) {
    await connection.rollback();
    
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot delete: Researcher is referenced in journals or papers' 
      });
    }
    
    console.error('Delete researcher error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error deleting researcher' 
    });
  } finally {
    connection.release();
  }
};

export const resetResearcherPassword = async (req, res) => {
  const { employeeId } = req.params;

  try {
    const [users] = await pool.execute(
      'SELECT ru.*, r.Name, r.Employee_ID FROM Researcher_User ru JOIN Researcher r ON ru.Employee_ID = r.Employee_ID WHERE ru.Employee_ID = ?',
      [employeeId]
    );

    if (users.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Researcher login account not found' 
      });
    }

    const user = users[0];

    const newPassword = generatePassword();
    const passwordHash = await bcrypt.hash(newPassword, 10);

    await pool.execute(
      'UPDATE Researcher_User SET Password_Hash = ?, Updated_At = NOW() WHERE Employee_ID = ?',
      [passwordHash, employeeId]
    );

    res.json({ 
      success: true, 
      message: 'Password reset successfully',
      credentials: {
        username: user.Username,
        password: newPassword,
        employee_id: employeeId,
        email: user.Email
      }
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error resetting password' 
    });
  }
};

export const getAllOffices = async (req, res) => {
  try {
    const [offices] = await pool.execute('SELECT * FROM Office ORDER BY Office_Number');
    res.json({ success: true, data: offices });
  } catch (error) {
    console.error('Get all offices error:', error);
    res.status(500).json({ success: false, message: 'Error retrieving offices' });
  }
};

export const createOffice = async (req, res) => {
  const { address, phone_extension } = req.body;

  try {
    const [result] = await pool.execute(
      'INSERT INTO Office (Address, Phone_Extension) VALUES (?, ?)',
      [address, phone_extension]
    );

    res.status(201).json({ 
      success: true, 
      data: { office_number: result.insertId },
      message: 'Office created successfully' 
    });
  } catch (error) {
    console.error('Create office error:', error);
    res.status(500).json({ success: false, message: 'Error creating office' });
  }
};

export const updateOffice = async (req, res) => {
  const { officeNumber } = req.params;
  const { address, phone_extension } = req.body;

  try {
    const [result] = await pool.execute(
      'UPDATE Office SET Address = ?, Phone_Extension = ? WHERE Office_Number = ?',
      [address, phone_extension, officeNumber]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Office not found' });
    }

    res.json({ success: true, message: 'Office updated successfully' });
  } catch (error) {
    console.error('Update office error:', error);
    res.status(500).json({ success: false, message: 'Error updating office' });
  }
};

export const deleteOffice = async (req, res) => {
  const { officeNumber } = req.params;

  try {
    const [result] = await pool.execute(
      'DELETE FROM Office WHERE Office_Number = ?',
      [officeNumber]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Office not found' });
    }

    res.json({ success: true, message: 'Office deleted successfully' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot delete: Office has researchers assigned' 
      });
    }
    console.error('Delete office error:', error);
    res.status(500).json({ success: false, message: 'Error deleting office' });
  }
};

export const getAllJournals = async (req, res) => {
  try {
    const [journals] = await pool.execute(
      `SELECT j.*, r.Name as Editor_Name 
       FROM Journal j 
       LEFT JOIN Researcher r ON j.Editor_Chief_ID = r.Employee_ID 
       ORDER BY j.Publication_Date DESC`
    );

    res.json({ success: true, data: journals });
  } catch (error) {
    console.error('Get all journals error:', error);
    res.status(500).json({ success: false, message: 'Error retrieving journals' });
  }
};

export const createJournal = async (req, res) => {
  const { title, volume_identifier, format, publication_date, editor_chief_id } = req.body;

  try {
    const [editors] = await pool.execute(
      'SELECT Employee_ID FROM Researcher WHERE Employee_ID = ?',
      [editor_chief_id]
    );

    if (editors.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Editor-in-Chief does not exist' 
      });
    }

    const [result] = await pool.execute(
      'INSERT INTO Journal (Title, Volume_Identifier, Format, Publication_Date, Editor_Chief_ID) VALUES (?, ?, ?, ?, ?)',
      [title, volume_identifier, format, publication_date, editor_chief_id]
    );

    res.status(201).json({ 
      success: true, 
      data: { journal_id: result.insertId },
      message: 'Journal created successfully' 
    });
  } catch (error) {
    console.error('Create journal error:', error);
    res.status(500).json({ success: false, message: 'Error creating journal' });
  }
};

export const updateJournal = async (req, res) => {
  const { journalId } = req.params;
  const { title, volume_identifier, format, publication_date, editor_chief_id } = req.body;

  try {
    const [result] = await pool.execute(
      'UPDATE Journal SET Title = ?, Volume_Identifier = ?, Format = ?, Publication_Date = ?, Editor_Chief_ID = ? WHERE Journal_ID = ?',
      [title, volume_identifier, format, publication_date, editor_chief_id, journalId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Journal not found' });
    }

    res.json({ success: true, message: 'Journal updated successfully' });
  } catch (error) {
    console.error('Update journal error:', error);
    res.status(500).json({ success: false, message: 'Error updating journal' });
  }
};

export const deleteJournal = async (req, res) => {
  const { journalId } = req.params;

  try {
    const [result] = await pool.execute(
      'DELETE FROM Journal WHERE Journal_ID = ?',
      [journalId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Journal not found' });
    }

    res.json({ success: true, message: 'Journal deleted successfully' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot delete: Journal has research papers' 
      });
    }
    console.error('Delete journal error:', error);
    res.status(500).json({ success: false, message: 'Error deleting journal' });
  }
};

export const getAllPapers = async (req, res) => {
  try {
    const [papers] = await pool.execute(
      `SELECT rp.*, r.Name as Lead_Author_Name, j.Title as Journal_Title 
       FROM Research_Paper rp 
       LEFT JOIN Researcher r ON rp.Lead_Author_ID = r.Employee_ID 
       LEFT JOIN Journal j ON rp.Journal_ID = j.Journal_ID 
       ORDER BY rp.Publication_Date DESC`
    );

    res.json({ success: true, data: papers });
  } catch (error) {
    console.error('Get all papers error:', error);
    res.status(500).json({ success: false, message: 'Error retrieving papers' });
  }
};

export const createPaper = async (req, res) => {
  const { title, abstract, publication_date, lead_author_id, journal_id } = req.body;

  try {
    const [authors] = await pool.execute(
      'SELECT Employee_ID FROM Researcher WHERE Employee_ID = ?',
      [lead_author_id]
    );

    const [journals] = await pool.execute(
      'SELECT Journal_ID FROM Journal WHERE Journal_ID = ?',
      [journal_id]
    );

    if (authors.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Lead author does not exist' 
      });
    }

    if (journals.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Journal does not exist' 
      });
    }

    const [result] = await pool.execute(
      'INSERT INTO Research_Paper (Title, Abstract, Publication_Date, Lead_Author_ID, Journal_ID) VALUES (?, ?, ?, ?, ?)',
      [title, abstract, publication_date, lead_author_id, journal_id]
    );

    await pool.execute(
      'INSERT INTO Writes (Researcher_ID, Paper_ID, Author_Role, Contribution_Order) VALUES (?, ?, ?, ?)',
      [lead_author_id, result.insertId, 'Lead', 1]
    );

    res.status(201).json({ 
      success: true, 
      data: { paper_id: result.insertId },
      message: 'Research paper created successfully' 
    });
  } catch (error) {
    console.error('Create paper error:', error);
    res.status(500).json({ success: false, message: 'Error creating paper' });
  }
};

export const updatePaper = async (req, res) => {
  const { paperId } = req.params;
  const { title, abstract, publication_date, lead_author_id, journal_id } = req.body;

  try {
    const [result] = await pool.execute(
      'UPDATE Research_Paper SET Title = ?, Abstract = ?, Publication_Date = ?, Lead_Author_ID = ?, Journal_ID = ? WHERE Paper_ID = ?',
      [title, abstract, publication_date, lead_author_id, journal_id, paperId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Paper not found' });
    }

    res.json({ success: true, message: 'Paper updated successfully' });
  } catch (error) {
    console.error('Update paper error:', error);
    res.status(500).json({ success: false, message: 'Error updating paper' });
  }
};

export const deletePaper = async (req, res) => {
  const { paperId } = req.params;

  try {
    const [result] = await pool.execute(
      'DELETE FROM Research_Paper WHERE Paper_ID = ?',
      [paperId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Paper not found' });
    }

    res.json({ success: true, message: 'Paper deleted successfully' });
  } catch (error) {
    console.error('Delete paper error:', error);
    res.status(500).json({ success: false, message: 'Error deleting paper' });
  }
};

export const getAllEquipmentAdmin = async (req, res) => {
  try {
    const [equipment] = await pool.execute(
      'SELECT * FROM Lab_Equipment ORDER BY Equipment_Name'
    );

    res.json({ success: true, data: equipment });
  } catch (error) {
    console.error('Get all equipment error:', error);
    res.status(500).json({ success: false, message: 'Error retrieving equipment' });
  }
};

export const createEquipment = async (req, res) => {
  const { equipment_name, primary_calibration } = req.body;

  try {
    const [result] = await pool.execute(
      'INSERT INTO Lab_Equipment (Equipment_Name, Primary_Calibration) VALUES (?, ?)',
      [equipment_name, primary_calibration]
    );

    res.status(201).json({ 
      success: true, 
      data: { equipment_id: result.insertId },
      message: 'Equipment created successfully' 
    });
  } catch (error) {
    console.error('Create equipment error:', error);
    res.status(500).json({ success: false, message: 'Error creating equipment' });
  }
};

export const updateEquipmentAdmin = async (req, res) => {
  const { equipmentId } = req.params;
  const { equipment_name, primary_calibration } = req.body;

  try {
    const [result] = await pool.execute(
      'UPDATE Lab_Equipment SET Equipment_Name = ?, Primary_Calibration = ? WHERE Equipment_ID = ?',
      [equipment_name, primary_calibration, equipmentId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Equipment not found' });
    }

    res.json({ success: true, message: 'Equipment updated successfully' });
  } catch (error) {
    console.error('Update equipment error:', error);
    res.status(500).json({ success: false, message: 'Error updating equipment' });
  }
};

export const deleteEquipmentAdmin = async (req, res) => {
  const { equipmentId } = req.params;

  try {
    const [result] = await pool.execute(
      'DELETE FROM Lab_Equipment WHERE Equipment_ID = ?',
      [equipmentId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Equipment not found' });
    }

    res.json({ success: true, message: 'Equipment deleted successfully' });
  } catch (error) {
    console.error('Delete equipment error:', error);
    res.status(500).json({ success: false, message: 'Error deleting equipment' });
  }
};

export const getOfficeOccupancyReport = async (req, res) => {
  try {
    const [report] = await pool.execute('SELECT * FROM v_report_office_occupancy');
    res.json({ success: true, data: report });
  } catch (error) {
    console.error('Office occupancy report error:', error);
    res.status(500).json({ success: false, message: 'Error generating report' });
  }
};

export const getEditorialLoadReport = async (req, res) => {
  try {
    const [report] = await pool.execute('SELECT * FROM v_report_editorial_load');
    res.json({ success: true, data: report });
  } catch (error) {
    console.error('Editorial load report error:', error);
    res.status(500).json({ success: false, message: 'Error generating report' });
  }
};

export const getPublishingTrendReport = async (req, res) => {
  try {
    const [report] = await pool.execute('SELECT * FROM v_report_publishing_trend');
    res.json({ success: true, data: report });
  } catch (error) {
    console.error('Publishing trend report error:', error);
    res.status(500).json({ success: false, message: 'Error generating report' });
  }
};

// ============================================================
// EXPRESS APP SETUP
// ============================================================
const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});
app.use('/api/', limiter);

// ============================================================
// ROUTES
// ============================================================

// Auth Routes
app.post('/api/auth/researcher/login', loginResearcher);
app.post('/api/auth/office/login', loginOfficeUser);
app.post('/api/auth/admin/login', loginAdmin);

// Researcher Routes
app.get('/api/researcher/profile', authenticate, authorizeResearcher, getResearcherProfile);
app.put('/api/researcher/profile', authenticate, authorizeResearcher, updateResearcherProfile);
app.get('/api/researcher/stats', authenticate, authorizeResearcher, getResearcherStats);
app.get('/api/researcher/papers', authenticate, authorizeResearcher, getMyPapers);
app.get('/api/researcher/papers/:paperId/coauthors', authenticate, authorizeResearcher, getPaperCoAuthors);
app.post('/api/researcher/papers/:paperId/coauthors', authenticate, authorizeResearcher, addCoAuthor);
app.delete('/api/researcher/papers/:paperId/coauthors/:researcherId', authenticate, authorizeResearcher, removeCoAuthor);
app.put('/api/researcher/papers/:paperId/coauthors/:researcherId', authenticate, authorizeResearcher, updateCoAuthorRole);
app.get('/api/researcher/skills', authenticate, authorizeResearcher, getMySkills);
app.post('/api/researcher/skills', authenticate, authorizeResearcher, addSkill);
app.put('/api/researcher/skills/:equipmentId', authenticate, authorizeResearcher, updateSkill);
app.delete('/api/researcher/skills/:equipmentId', authenticate, authorizeResearcher, removeSkill);
app.get('/api/researcher/journals', authenticate, authorizeResearcher, getMyJournals);
app.get('/api/researcher/lookup/researchers', authenticate, authorizeResearcher, getResearchersLookup);
app.get('/api/researcher/lookup/equipment', authenticate, authorizeResearcher, getEquipmentLookup);
app.put('/api/researcher/papers/:paperId', authenticate, authorizeResearcher, updateMyPaper);
// Office Routes
app.get('/api/office/profile', authenticate, authorizeOffice, getOfficeProfile);
app.get('/api/office/researchers', authenticate, authorizeOffice, getOfficeResearchers);
app.get('/api/office/researchers/:employeeId', authenticate, authorizeOffice, getResearcherDetail);

// Admin Routes - Researchers
app.get('/api/admin/researchers', authenticate, authorizeAdmin, getAllResearchersAdmin);
app.post('/api/admin/researchers', authenticate, authorizeAdmin, createResearcherUpdated);
app.put('/api/admin/researchers/:employeeId', authenticate, authorizeAdmin, updateResearcherAdmin);
app.delete('/api/admin/researchers/:employeeId', authenticate, authorizeAdmin, deleteResearcherAdmin);
app.post('/api/admin/researchers/:employeeId/reset-password', authenticate, authorizeAdmin, resetResearcherPasswordUpdated);

// Admin Routes - Offices
app.get('/api/admin/offices', authenticate, authorizeAdmin, getAllOffices);
app.post('/api/admin/offices', authenticate, authorizeAdmin, createOffice);
app.put('/api/admin/offices/:officeNumber', authenticate, authorizeAdmin, updateOffice);
app.delete('/api/admin/offices/:officeNumber', authenticate, authorizeAdmin, deleteOffice);

// Admin Routes - Journals
app.get('/api/admin/journals', authenticate, authorizeAdmin, getAllJournals);
app.post('/api/admin/journals', authenticate, authorizeAdmin, createJournal);
app.put('/api/admin/journals/:journalId', authenticate, authorizeAdmin, updateJournal);
app.delete('/api/admin/journals/:journalId', authenticate, authorizeAdmin, deleteJournal);
app.get('/api/admin/journals/:journalId/papers', authenticate, authorizeAdmin, getJournalPapers);

// Admin Routes - Papers
app.get('/api/admin/papers', authenticate, authorizeAdmin, getAllPapers);
app.post('/api/admin/papers', authenticate, authorizeAdmin, createPaper);
app.put('/api/admin/papers/:paperId', authenticate, authorizeAdmin, updatePaper);
app.delete('/api/admin/papers/:paperId', authenticate, authorizeAdmin, deletePaper);

// Admin Routes - Equipment
app.get('/api/admin/equipment', authenticate, authorizeAdmin, getAllEquipmentAdmin);
app.post('/api/admin/equipment', authenticate, authorizeAdmin, createEquipment);
app.put('/api/admin/equipment/:equipmentId', authenticate, authorizeAdmin, updateEquipmentAdmin);
app.delete('/api/admin/equipment/:equipmentId', authenticate, authorizeAdmin, deleteEquipmentAdmin);

// Admin Routes - Reports
app.get('/api/admin/reports/office-occupancy', authenticate, authorizeAdmin, getOfficeOccupancyReport);
app.get('/api/admin/reports/editorial-load', authenticate, authorizeAdmin, getEditorialLoadReport);
app.get('/api/admin/reports/publishing-trend', authenticate, authorizeAdmin, getPublishingTrendReport);

// Setup route (temporary)
app.post('/api/setup/hash-passwords', async (req, res) => {
  try {
    const passwordHash = await bcrypt.hash('password', 10);
    
    await pool.execute(
      'UPDATE Admin_User SET Password_Hash = ? WHERE Username = ?',
      [passwordHash, 'admin']
    );
    
    await pool.execute(
      'UPDATE Office_User SET Password_Hash = ?',
      [passwordHash]
    );
    
    res.json({ 
      success: true, 
      message: 'Passwords updated successfully' 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});
// Add this test route to your server.js file (before the Health Check route)

// Email Test Route - Add this temporarily to test email
app.post('/api/test/email', async (req, res) => {
  try {
    console.log('🧪 Testing email configuration...');
    console.log('EMAIL_USER:', process.env.EMAIL_USER);
    console.log('EMAIL_PASSWORD exists:', !!process.env.EMAIL_PASSWORD);
    console.log('EMAIL_PASSWORD length:', process.env.EMAIL_PASSWORD?.length);
    
    const transporter = createEmailTransporter();
    
    // Test verification
    await transporter.verify();
    console.log('✅ SMTP connection verified');
    
    // Send test email
    const testCredentials = {
      username: 'testuser',
      password: 'testpass123',
      employee_id: 999,
      email: req.body.test_email || process.env.EMAIL_USER,
      researcher_name: 'Test Researcher'
    };
    
    const info = await transporter.sendMail({
      from: `"Scientific Publication System" <${process.env.EMAIL_USER}>`,
      to: testCredentials.email,
      subject: '🧪 Test Email - Scientific Publication System',
      html: getWelcomeEmailTemplate(testCredentials)
    });
    
    console.log('✅ Test email sent:', info.messageId);
    
    res.json({
      success: true,
      message: 'Test email sent successfully',
      messageId: info.messageId,
      recipient: testCredentials.email
    });
    
  } catch (error) {
    console.error('❌ Email test failed:', error);
    res.status(500).json({
      success: false,
      message: 'Email test failed',
      error: error.message,
      details: {
        code: error.code,
        command: error.command,
        response: error.response,
        responseCode: error.responseCode
      }
    });
  }
});
// Health Check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    message: 'Route not found' 
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Global error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});