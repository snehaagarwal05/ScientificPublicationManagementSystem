// Create a new file: test-email.js
// Run this with: node test-email.js

import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

console.log('='.repeat(60));
console.log('EMAIL CONFIGURATION DIAGNOSTICS');
console.log('='.repeat(60));

console.log('\n1. Environment Variables Check:');
console.log('   EMAIL_USER:', process.env.EMAIL_USER || '❌ NOT SET');
console.log('   EMAIL_PASSWORD:', process.env.EMAIL_PASSWORD ? '✅ SET' : '❌ NOT SET');
console.log('   Password Length:', process.env.EMAIL_PASSWORD?.length || 0, 'characters');
console.log('   FRONTEND_URL:', process.env.FRONTEND_URL || '❌ NOT SET');

if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
  console.error('\n❌ ERROR: Email credentials not found in .env file!');
  process.exit(1);
}

console.log('\n2. Creating Email Transporter...');
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  },
  debug: true, // Enable debug output
  logger: true  // Log to console
});

console.log('   ✅ Transporter created');

console.log('\n3. Verifying SMTP Connection...');
try {
  await transporter.verify();
  console.log('   ✅ SMTP connection verified successfully!');
} catch (error) {
  console.error('   ❌ SMTP verification failed:');
  console.error('   Error:', error.message);
  console.error('   Code:', error.code);
  
  if (error.code === 'EAUTH') {
    console.error('\n   💡 SOLUTION: Invalid Gmail App Password');
    console.error('   Please follow these steps:');
    console.error('   1. Go to: https://myaccount.google.com/apppasswords');
    console.error('   2. Enable 2-Step Verification if not already enabled');
    console.error('   3. Generate a NEW App Password');
    console.error('   4. Update EMAIL_PASSWORD in your .env file');
  }
  
  process.exit(1);
}

console.log('\n4. Sending Test Email...');
try {
  const info = await transporter.sendMail({
    from: `"Scientific Publication System Test" <${process.env.EMAIL_USER}>`,
    to: process.env.EMAIL_USER, // Send to yourself
    subject: '🧪 Test Email - System Check',
    html: `
      <h1>✅ Email System Working!</h1>
      <p>If you're reading this, your email configuration is correct.</p>
      <p><strong>Sent at:</strong> ${new Date().toLocaleString()}</p>
    `
  });
  
  console.log('   ✅ Test email sent successfully!');
  console.log('   Message ID:', info.messageId);
  console.log('   Check your inbox:', process.env.EMAIL_USER);
  
} catch (error) {
  console.error('   ❌ Failed to send test email:');
  console.error('   Error:', error.message);
  process.exit(1);
}

console.log('\n' + '='.repeat(60));
console.log('✅ ALL TESTS PASSED - Email system is working!');
console.log('='.repeat(60));