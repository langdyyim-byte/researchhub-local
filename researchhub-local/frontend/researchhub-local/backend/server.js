// ណំចូលប្រឡុកទ្រង់ទាំងអស់ដែលចំបាច់ - Import all necessary libraries
import "dotenv/config";        // សម្រាប់ការកំណត់របៀបរបរ - For environment configuration
import cors from "cors";         // អនុញ្ញាតការស្នើសុំពី domain ផ្សេងទៀត - Allow requests from different domains
import express from "express";   // ក្រោបរច័សម្រាប់បង្កើត server - Framework for building server
import { createPool } from "mysql2/promise"; // បង្កើតការទាក់ទងមូលដ្ហានទិន្នន័យ - Create database connection pool
import crypto from "crypto";     // សម្រាប់ការកូដនិង hash - For encryption and hashing

// កំណត់រច័សម្ព័ន្ធ៍របស់ server - Server configuration
const PORT = Number(process.env.PORT || 4000);  // ចំណុច port (លេខ 4000 ជាលំនំដើង) - Port number (default 4000)
const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-in-production"; // សំចាត់សម្រាប់ JWT - Secret key for JWT

// កំណត់រច័សម្ព័ន្ធ៍របស់មូលដ្ហានទិន្នន័យ - Database configuration
const DB_CONFIG = {
  host: process.env.DB_HOST || "localhost",      // អាសយដ្ហាន server - Server address
  port: Number(process.env.DB_PORT || 3306),      // ចំណុច port MySQL - MySQL port number
  user: process.env.DB_USER || "root",           // ឈ្មោះអ្នកប្រើប្រាស់ - Username
  password: process.env.DB_PASSWORD || "",       // ពាក្យសម្ងាត់ - Password
  database: process.env.DB_NAME || "researchhub", // ឈ្មោះមូលដ្ហានទិន្នន័យ - Database name
  connectionLimit: 10  // ចំនួនការទាក់ទងអតិបរមា - Maximum connections
};

// បង្កើត Express app និង database connection pool - Create Express app and database connection pool
const app = express();
const pool = createPool(DB_CONFIG);

// Middleware សម្រាប់ទទួលយក requests - Middleware to accept requests
app.use(cors());  // អនុញ្ញាតការស្នើសុំពី frontend - Allow requests from frontend
app.use(express.json({ limit: "15mb" }));  // អានទិន្នន័យ JSON (អតិបរមា 15MB) - Parse JSON data (max 15MB)

// Middleware ពិនិត្យ JWT token - Middleware to verify JWT token
// ត្រូវការសម្រាប់គ្រប់ endpoint ដែលត្រូវការការផ្ទៀងផ្ទាត់ - Required for all endpoints that need authentication
const verifyToken = (req, res, next) => {
  // យក token ពី header - Get token from header
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) {
    console.error("No token provided");
    return res.status(401).json({ message: "Unauthorized" });
  }
  try {
    // ឌិកូដ token ដើម្បីទទួលបានព័ត៌មានអ្នកប្រើប្រាស់ - Decode token to get user information
    const decoded = JSON.parse(Buffer.from(token.split(".")[1], "base64").toString());
    console.log("Decoded token:", decoded);
    req.user = decoded;  // រក្សាទុកព័ត៌មានអ្នកប្រើប្រាស់ក្នុង request - Store user info in request
    next();  // បន្តទៅ function បន្ទាប់ - Continue to next function
  } catch (error) {
    console.error("Token decode error:", error);
    res.status(401).json({ message: "Invalid token" });
  }
};

// ជំនួយបង្កើត JWT token - Helper to create JWT token
// ប្រើនៅពេលអ្នកប្រើប្រាស់ចូល ឬចុះឈ្មោះ - Used when user logs in or registers
const createJWT = (user) => {
  // បង្កើត header, payload និង signature - Create header, payload and signature
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64");
  const payload = Buffer.from(JSON.stringify({ userId: user.id, email: user.email, role: user.role })).toString("base64");
  const signature = crypto.createHmac("sha256", JWT_SECRET).update(`${header}.${payload}`).digest("base64");
  return `${header}.${payload}.${signature}`;
};

// Hash ពាក្យសម្ងាត់ (សាមញ្ញសម្រាប់ demo - ប្រើ bcrypt ក្នុង production) - Hash password (simple for demo - use bcrypt in production)
const hashPassword = (password) => crypto.createHash("sha256").update(password).digest("hex");

// ជំនួយសម្រាប់បង្កើតការជូនដំណឹង - Helper function to create notifications
// អនុញ្ញាតឱ្យយើងបញ្ជូនសារជូនដំណឹងទៅអ្នកប្រើប្រាស់
const createNotification = async (userId, type, title, message, relatedId = null) => {
  // បង្កើត ID តែមួយគត់សម្រាប់ការជូនដំណឹង - Generate unique ID for notification
  const notificationId = crypto.randomUUID();
  
  // បញ្ចូលការជូនដំណឹងទៅក្នុងមូលដ្ឋានទិន្នន័យ - Insert notification into database
  await pool.execute(
    "INSERT INTO notifications (id, userId, type, title, message, isRead, createdAt, relatedId) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [notificationId, userId, type, title, message, false, Date.now(), relatedId]
  );
  return notificationId;
};

// ជំនួយសម្រាប់ជូនដំណឹងអ្នកគ្រប់គ្រងទាំងអស់ - Helper function to notify all admins
// ប្រើនៅពេលត្រូវការជូនដំណឹងទៅអ្នកគ្រប់គ្រងទាំងអស់ក្នុងពេលតែមួយ
const notifyAllAdmins = async (type, title, message, relatedId = null) => {
  // ស្វែងរកអ្នកគ្រប់គ្រងទាំងអស់ពីមូលដ្ឋានទិន្នន័យ - Find all admins from database
  const [admins] = await pool.query("SELECT id FROM users WHERE role = 'admin'");
  
  // បញ្ជូនការជូនដំណឹងទៅអ្នកគ្រប់គ្រងម្នាក់ៗ - Send notification to each admin
  for (const admin of admins) {
    await createNotification(admin.id, type, title, message, relatedId);
  }
};

// ជំនួយបង្កើតតារាងក្នុងមូលដ្ហានទិន្នន័យ - Function to create database tables
// បង្កើតតារាងប្រសិនបើវាមិនទាន់មាន (រក្សាទិន្នន័យចាស់) - Create tables if they don't exist (preserves old data)
const ensureTable = async () => {
  // បង្កើតតារាងអ្នកប្រើប្រាស់ - Create users table
  // រក្សាទុក: id, email, ពាក្យសម្ងាត់, តួនាទី, រូបភាព - Stores: id, email, password, role, profile image
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(64) PRIMARY KEY,
      email VARCHAR(100) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'user',
      profile_image TEXT,
      createdAt BIGINT NOT NULL
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
  `);

  // បង្កើតតារាងធាតុស្រាវជ្រាវ - Create research items table
  // រក្សាទុក: ចំណងជើង, មាតិកា, URL, ប្រភេទ, tags, summary - Stores: title, content, URL, type, tags, summary
  await pool.query(`
    CREATE TABLE IF NOT EXISTS research_items (
      id VARCHAR(64) PRIMARY KEY,
      userId VARCHAR(64) NOT NULL,
      title VARCHAR(255) NOT NULL,
      content MEDIUMTEXT NOT NULL,
      url TEXT,
      type VARCHAR(32) NOT NULL,
      tags JSON,
      summary TEXT,
      createdAt BIGINT NOT NULL,
      is_trashed BOOLEAN DEFAULT FALSE,
      KEY idx_userId (userId),
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
  `);

  // បន្ថែមកូលុម is_trashed ប្រសិនបើវាមិនទាន់មាន - Add is_trashed column if it doesn't exist
  // ប្រើសម្រាប់ដាក់ធាតុទៅក្នុងធូ (Trash) - Used to put items in trash
  try {
    await pool.query(`
      ALTER TABLE research_items 
      ADD COLUMN is_trashed BOOLEAN DEFAULT FALSE;
    `);
    console.log('Added is_trashed column to research_items table');
  } catch (error) {
    // កូលុមមានរួចហើយ មិនយកចិត្តទុកដាក់កំហុស - Column already exists, ignore the error
    if (!error.message.includes('Duplicate column name')) {
      console.error('Error adding is_trashed column:', error.message);
    }
  }

  // បង្កើតតារាងសំណើផ្លាស់ប្តូរពាក្យសម្ងាត់ - Create password change requests table
  // រក្សាទុកសំណើផ្លាស់ប្តូរពាក្យសម្ងាត់ទាំងអស់ - Stores all password change requests
  await pool.query(`
    CREATE TABLE IF NOT EXISTS password_change_requests (
      id VARCHAR(64) PRIMARY KEY,
      userId VARCHAR(64) NOT NULL,
      oldPassword VARCHAR(255) NOT NULL,
      newPassword VARCHAR(255) NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'pending',
      createdAt BIGINT NOT NULL,
      processedAt BIGINT,
      processedBy VARCHAR(64),
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (processedBy) REFERENCES users(id) ON DELETE SET NULL
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
  `);

  // បង្កើតតារាងការជូនដំណឹង - Create notifications table
  // រក្សាទុកការជូនដំណឹងសម្រាប់អ្នកប្រើប្រាស់និមួយៗ - Stores notifications for each user
  await pool.query(`
    CREATE TABLE IF NOT EXISTS notifications (
      id VARCHAR(64) PRIMARY KEY,
      userId VARCHAR(64) NOT NULL,
      type VARCHAR(50) NOT NULL,
      title VARCHAR(255) NOT NULL,
      message TEXT NOT NULL,
      isRead BOOLEAN DEFAULT FALSE,
      createdAt BIGINT NOT NULL,
      relatedId VARCHAR(64),
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
      KEY idx_userId_isRead (userId, isRead),
      KEY idx_createdAt (createdAt)
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
  `);
};

// ចំណុចចូលប្រើប្រាស់សម្រាប់ការផ្ទៀងផ្ទាត់ - Authentication endpoints
// ចុះឈ្មោះគណនីថ្មី - Register new account
app.post("/api/auth/register", async (req, res) => {
  const { email, password } = req.body;
  
  // ពិនិត្យ email និងពាក្យសម្ងាត់ - Validate email and password
  if (!email || !password || password.length < 6) {
    return res.status(400).json({ message: "Invalid email or password (min 6 chars)" });
  }
  
  // ពិនិត្យទម្រង់ email - Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ message: "Invalid email format" });
  }
  
  try {
    // បង្កើត ID តែមួយគត់ និង hash ពាក្យសម្ងាត់ - Generate unique ID and hash password
    const userId = crypto.randomUUID();
    const hashedPassword = hashPassword(password);
    
    // បញ្ចូលអ្នកប្រើប្រាស់ថ្មីទៅក្នុងមូលដ្ឋានទិន្នន័យ - Insert new user into database
    await pool.execute(
      "INSERT INTO users (id, email, password, role, createdAt) VALUES (?, ?, ?, ?, ?)",
      [userId, email, hashedPassword, "user", Date.now()]
    );
    
    // បង្កើត token សម្រាប់អ្នកប្រើប្រាស់ - Create token for user
    const user = { id: userId, email, role: "user" };
    const token = createJWT(user);
    
    res.status(201).json({ user, token });
  } catch (error) {
    // ប្រសិនបើ email មានរួចហើយ - If email already exists
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ message: "Email already registered" });
    }
    console.error("Register error", error);
    res.status(500).json({ message: "Registration failed" });
  }
});

// ចូលប្រើប្រាស់គណនី - Login to account
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  
  // ពិនិត្យថាបានផ្តល់ email និងពាក្យសម្ងាត់ - Check if email and password provided
  if (!email || !password) {
    return res.status(400).json({ message: "Email and password required" });
  }
  
  try {
    // ស្វែងរកអ្នកប្រើប្រាស់តាម email - Find user by email
    const [rows] = await pool.query("SELECT * FROM users WHERE email = ?", [email]);
    const user = rows?.[0];
    
    // ពិនិត្យអ្នកប្រើប្រាស់ និងពាក្យសម្ងាត់ - Verify user and password
    if (!user || user.password !== hashPassword(password)) {
      return res.status(401).json({ message: "Invalid username or password" });
    }
    
    // បង្កើត token និងត្រឡប់ទិន្នន័យអ្នកប្រើប្រាស់ - Create token and return user data
    const token = createJWT(user);
    res.json({ user: { id: user.id, email: user.email, role: user.role, profile_image: user.profile_image }, token });
  } catch (error) {
    console.error("Login error", error);
    res.status(500).json({ message: "Login failed" });
  }
});

// Update user profile
app.put("/api/user/profile", verifyToken, async (req, res) => {
  const { profile_image } = req.body;
  const userId = req.user.userId;

  try {
    await pool.execute(
      "UPDATE users SET profile_image = ? WHERE id = ?",
      [profile_image, userId]
    );
    res.json({ message: "Profile updated successfully", profile_image });
  } catch (error) {
    console.error("Failed to update profile", error);
    res.status(500).json({ message: "Failed to update profile" });
  }
});

// ដាក់ស្នើសំណើផ្លាស់ប្តូរពាក្យសម្ងាត់ - Submit password change request
app.post("/api/user/password-change-request", verifyToken, async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  const userId = req.user.userId;

  // ពិនិត្យថាបានផ្តល់ពាក្យសម្ងាត់ចាស់ និងថ្មី - Check if old and new passwords are provided
  if (!oldPassword || !newPassword) {
    return res.status(400).json({ message: "Old password and new password are required" });
  }

  // ពិនិត្យប្រវែងពាក្យសម្ងាត់ថ្មី - Check new password length
  if (newPassword.length < 6) {
    return res.status(400).json({ message: "New password must be at least 6 characters" });
  }

  try {
    // ពិនិត្យថាពាក្យសម្ងាត់ចាស់ត្រឹមត្រូវឬទេ - Verify old password is correct
    const [rows] = await pool.query("SELECT password FROM users WHERE id = ?", [userId]);
    const user = rows?.[0];
    
    if (!user || user.password !== hashPassword(oldPassword)) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    // ពិនិត្យថាមានសំណើកំពុងរង់ចាំឬទេ - Check if there's already a pending request
    const [existingRequests] = await pool.query(
      "SELECT id FROM password_change_requests WHERE userId = ? AND status = 'pending'",
      [userId]
    );

    if (existingRequests.length > 0) {
      return res.status(400).json({ message: "You already have a pending password change request" });
    }

    // បង្កើតសំណើផ្លាស់ប្តូរពាក្យសម្ងាត់ - Create the password change request
    const requestId = crypto.randomUUID();
    const hashedOldPassword = hashPassword(oldPassword);
    const hashedNewPassword = hashPassword(newPassword);
    
    await pool.execute(
      "INSERT INTO password_change_requests (id, userId, oldPassword, newPassword, status, createdAt) VALUES (?, ?, ?, ?, ?, ?)",
      [requestId, userId, hashedOldPassword, hashedNewPassword, "pending", Date.now()]
    );

    // ទទួលបាន email របស់អ្នកប្រើប្រាស់សម្រាប់ការជូនដំណឹង - Get user email for notification
    const [userRows] = await pool.query("SELECT email FROM users WHERE id = ?", [userId]);
    const userEmail = userRows?.[0]?.email;

    // ជូនដំណឹងអ្នកគ្រប់គ្រងទាំងអស់ - Notify all admins
    await notifyAllAdmins(
      "password_change_request",
      "Password Change Request",
      `${userEmail} wants to change password`,
      requestId
    );

    res.status(201).json({ 
      message: "Password change request submitted successfully. Waiting for admin approval.",
      requestId 
    });
  } catch (error) {
    console.error("Failed to submit password change request", error);
    res.status(500).json({ message: "Failed to submit password change request" });
  }
});

// ទទួលបានសំណើផ្លាស់ប្តូរពាក្យសម្ងាត់របស់អ្នកប្រើប្រាស់ - Get user's password change requests
app.get("/api/user/password-change-requests", verifyToken, async (req, res) => {
  const userId = req.user.userId;

  try {
    // ស្វែងរកសំណើរបស់អ្នកប្រើប្រាស់បច្ចុប្បន្ន - Find current user's requests
    const [requests] = await pool.query(
      "SELECT id, status, createdAt, processedAt FROM password_change_requests WHERE userId = ? ORDER BY createdAt DESC",
      [userId]
    );
    res.json(requests);
  } catch (error) {
    console.error("Failed to fetch password change requests", error);
    res.status(500).json({ message: "Failed to load password change requests" });
  }
});

// Get current user profile
app.get("/api/user/profile", verifyToken, async (req, res) => {
  const userId = req.user.userId;

  try {
    const [rows] = await pool.query(
      "SELECT id, email, role, profile_image, createdAt FROM users WHERE id = ?",
      [userId]
    );
    const user = rows?.[0];
    
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    res.json(user);
  } catch (error) {
    console.error("Failed to fetch profile", error);
    res.status(500).json({ message: "Failed to load profile" });
  }
});

// Middleware to check admin role
const verifyAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: "Access denied. Admin only." });
  }
  next();
};

// Admin endpoints
app.get("/api/admin/users", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const [users] = await pool.query("SELECT id, email, role, profile_image, createdAt FROM users ORDER BY createdAt DESC");
    res.json(users);
  } catch (error) {
    console.error("Failed to fetch users", error);
    res.status(500).json({ message: "Failed to load users" });
  }
});

app.put("/api/admin/users/:id/password", verifyToken, verifyAdmin, async (req, res) => {
  const { id } = req.params;
  const { password } = req.body;

  if (!password || password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters" });
  }

  try {
    const hashedPassword = hashPassword(password);
    await pool.execute("UPDATE users SET password = ? WHERE id = ?", [hashedPassword, id]);
    res.json({ message: "Password updated successfully" });
  } catch (error) {
    console.error("Failed to update password", error);
    res.status(500).json({ message: "Failed to update password" });
  }
});

app.delete("/api/admin/users/:id", verifyToken, verifyAdmin, async (req, res) => {
  const { id } = req.params;

  // Prevent deleting yourself
  if (id === req.user.userId) {
    return res.status(400).json({ message: "Cannot delete your own account" });
  }

  try {
    // Get the user to be deleted
    const [userToDelete] = await pool.query("SELECT role FROM users WHERE id = ?", [id]);
    const user = userToDelete?.[0];

    // Check if this is an admin account
    if (user?.role === 'admin') {
      // Count total admin accounts
      const [adminUsers] = await pool.query("SELECT COUNT(*) as count FROM users WHERE role = 'admin'");
      const adminCount = adminUsers[0]?.count || 0;

      // Prevent deleting if this is the only admin
      if (adminCount <= 1) {
        return res.status(400).json({ message: "Cannot delete the last admin account. At least one admin must exist." });
      }
    }

    await pool.execute("DELETE FROM users WHERE id = ?", [id]);
    res.json({ message: "User deleted successfully" });
  } catch (error) {
    console.error("Failed to delete user", error);
    res.status(500).json({ message: "Failed to delete user" });
  }
});

app.post("/api/admin/create-admin", verifyToken, verifyAdmin, async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  // Basic email validation
  if (!email.includes("@")) {
    return res.status(400).json({ message: "Invalid email address" });
  }

  // Password strength validation
  if (password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters" });
  }

  try {
    // Check if email already exists
    const [existingUsers] = await pool.query("SELECT id FROM users WHERE email = ?", [email]);
    if (existingUsers.length > 0) {
      return res.status(400).json({ message: "Email already exists" });
    }

    // Create the new admin account
    const hashedPassword = hashPassword(password);
    const userId = crypto.randomBytes(32).toString("hex");
    const createdAt = Date.now();
    
    const [result] = await pool.execute(
      "INSERT INTO users (id, email, password, role, createdAt) VALUES (?, ?, ?, 'admin', ?)",
      [userId, email, hashedPassword, createdAt]
    );

    res.status(201).json({ 
      message: "Admin account created successfully",
      adminId: userId,
      email: email
    });
  } catch (error) {
    console.error("Failed to create admin account", error);
    res.status(500).json({ message: "Failed to create admin account" });
  }
});

// អ្នកគ្រប់គ្រងទទួលបានសំណើទាំងអស់ - Get all password change requests (Admin)
app.get("/api/admin/password-change-requests", verifyToken, verifyAdmin, async (req, res) => {
  try {
    // ស្វែងរកសំណើទាំងអស់ជាមួយព័ត៌មានអ្នកប្រើប្រាស់ - Find all requests with user info
    // រៀបតាមស្ថានភាព: pending > approved > rejected - Sort by status: pending > approved > rejected
    const [requests] = await pool.query(`
      SELECT 
        pcr.id, 
        pcr.userId, 
        pcr.status, 
        pcr.createdAt, 
        pcr.processedAt,
        pcr.processedBy,
        u.email as userEmail
      FROM password_change_requests pcr
      JOIN users u ON pcr.userId = u.id
      ORDER BY 
        CASE pcr.status 
          WHEN 'pending' THEN 1 
          WHEN 'approved' THEN 2 
          WHEN 'rejected' THEN 3 
        END,
        pcr.createdAt DESC
    `);
    res.json(requests);
  } catch (error) {
    console.error("Failed to fetch password change requests", error);
    res.status(500).json({ message: "Failed to load password change requests" });
  }
});

// អនុម័ត ឬបដិសេធសំណើផ្លាស់ប្តូរពាក្យសម្ងាត់ - Approve or reject password change request
app.put("/api/admin/password-change-requests/:id", verifyToken, verifyAdmin, async (req, res) => {
  const { id } = req.params;
  const { action } = req.body; // 'approve' ឬ 'reject' - 'approve' or 'reject'
  const adminId = req.user.userId;

  // ពិនិត្យសកម្មភាពត្រឹមត្រូវ - Validate action
  if (!action || !['approve', 'reject'].includes(action)) {
    return res.status(400).json({ message: "Invalid action. Must be 'approve' or 'reject'" });
  }

  try {
    // ទទួលបានព័ត៌មានលម្អិតរបស់សំណើ - Get the request details
    const [requests] = await pool.query(
      "SELECT userId, newPassword, status FROM password_change_requests WHERE id = ?",
      [id]
    );
    
    const request = requests?.[0];
    if (!request) {
      return res.status(404).json({ message: "Password change request not found" });
    }

    // ពិនិត្យថាសំណើកំពុងរង់ចាំឬទេ - Check if request is still pending
    if (request.status !== 'pending') {
      return res.status(400).json({ message: "This request has already been processed" });
    }

    const newStatus = action === 'approve' ? 'approved' : 'rejected';
    const processedAt = Date.now();

    // ធ្វើបច្ចុប្បន្នភាពស្ថានភាពសំណើ - Update the request status
    await pool.execute(
      "UPDATE password_change_requests SET status = ?, processedAt = ?, processedBy = ? WHERE id = ?",
      [newStatus, processedAt, adminId, id]
    );

    // ប្រសិនបើអនុម័ត ធ្វើបច្ចុប្បន្នភាពពាក្យសម្ងាត់របស់អ្នកប្រើប្រាស់ - If approved, update the user's password
    if (action === 'approve') {
      await pool.execute(
        "UPDATE users SET password = ? WHERE id = ?",
        [request.newPassword, request.userId]
      );

      // ជូនដំណឹងអ្នកប្រើប្រាស់អំពីការអនុម័ត - Notify user of approval
      await createNotification(
        request.userId,
        "password_change_approved",
        "Password Change Approved",
        "Request approved. Please login with your new password.",
        id
      );
    } else {
      // ជូនដំណឹងអ្នកប្រើប្រាស់អំពីការបដិសេធ - Notify user of rejection
      await createNotification(
        request.userId,
        "password_change_rejected",
        "Password Change Rejected",
        "Request rejected by administrator.",
        id
      );
    }

    res.json({ 
      message: `Password change request ${newStatus} successfully`,
      status: newStatus,
      userId: request.userId
    });
  } catch (error) {
    console.error("Failed to process password change request", error);
    res.status(500).json({ message: "Failed to process password change request" });
  }
});

// ចំណុចចូលប្រើប្រាស់សម្រាប់ការជូនដំណឹង - Notification endpoints
// អនុញ្ញាតឱ្យអ្នកប្រើប្រាស់មើល និងគ្រប់គ្រងការជូនដំណឹងរបស់ពួកគេ

// ទទួលបានការជូនដំណឹងទាំងអស់សម្រាប់អ្នកប្រើប្រាស់បច្ចុប្បន្ន - Get all notifications for current user
app.get("/api/notifications", verifyToken, async (req, res) => {
  const userId = req.user.userId;

  try {
    // ស្វែងរកការជូនដំណឹងចំនួន 50 ចុងក្រោយបំផុត - Find latest 50 notifications
    const [notifications] = await pool.query(
      "SELECT * FROM notifications WHERE userId = ? ORDER BY createdAt DESC LIMIT 50",
      [userId]
    );
    res.json(notifications);
  } catch (error) {
    console.error("Failed to fetch notifications", error);
    res.status(500).json({ message: "Failed to load notifications" });
  }
});

// ទទួលបានចំនួនការជូនដំណឹងដែលមិនទាន់បានអាន - Get count of unread notifications
app.get("/api/notifications/unread-count", verifyToken, async (req, res) => {
  const userId = req.user.userId;

  try {
    // រាប់ការជូនដំណឹងដែលមិនទាន់បានអាន - Count unread notifications
    const [result] = await pool.query(
      "SELECT COUNT(*) as count FROM notifications WHERE userId = ? AND isRead = FALSE",
      [userId]
    );
    res.json({ count: result[0]?.count || 0 });
  } catch (error) {
    console.error("Failed to fetch unread count", error);
    res.status(500).json({ message: "Failed to load unread count" });
  }
});

// សម្គាល់ការជូនដំណឹងថាបានអានហើយ - Mark notification as read
app.put("/api/notifications/:id/read", verifyToken, async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;

  try {
    // ធ្វើបច្ចុប្បន្នភាពស្ថានភាពអានសម្រាប់ការជូនដំណឹងនេះ - Update read status for this notification
    await pool.execute(
      "UPDATE notifications SET isRead = TRUE WHERE id = ? AND userId = ?",
      [id, userId]
    );
    res.json({ message: "Notification marked as read" });
  } catch (error) {
    console.error("Failed to mark notification as read", error);
    res.status(500).json({ message: "Failed to update notification" });
  }
});

// សម្គាល់ការជូនដំណឹងទាំងអស់ថាបានអានហើយ - Mark all notifications as read
app.put("/api/notifications/mark-all-read", verifyToken, async (req, res) => {
  const userId = req.user.userId;

  try {
    // ធ្វើបច្ចុប្បន្នភាពការជូនដំណឹងទាំងអស់របស់អ្នកប្រើប្រាស់ - Update all user's notifications
    await pool.execute(
      "UPDATE notifications SET isRead = TRUE WHERE userId = ? AND isRead = FALSE",
      [userId]
    );
    res.json({ message: "All notifications marked as read" });
  } catch (error) {
    console.error("Failed to mark all as read", error);
    res.status(500).json({ message: "Failed to update notifications" });
  }
});

// លុបការជូនដំណឹងទាំងអស់ - Delete all notifications
// ត្រូវដាក់មុន /:id ដើម្បីកុំឱ្យ Express យល់ "clear-all" ជា ID - Must be before /:id route
app.delete("/api/notifications/clear-all", verifyToken, async (req, res) => {
  const userId = req.user.userId;

  try {
    // លុបការជូនដំណឹងទាំងអស់របស់អ្នកប្រើប្រាស់ - Delete all user's notifications
    await pool.execute(
      "DELETE FROM notifications WHERE userId = ?",
      [userId]
    );
    res.json({ message: "All notifications deleted" });
  } catch (error) {
    console.error("Failed to delete all notifications", error);
    res.status(500).json({ message: "Failed to delete notifications" });
  }
});

// លុបការជូនដំណឹងមួយ - Delete a single notification
app.delete("/api/notifications/:id", verifyToken, async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;

  try {
    // លុបការជូនដំណឹងពីមូលដ្ឋានទិន្នន័យ - Delete notification from database
    await pool.execute(
      "DELETE FROM notifications WHERE id = ? AND userId = ?",
      [id, userId]
    );
    res.json({ message: "Notification deleted" });
  } catch (error) {
    console.error("Failed to delete notification", error);
    res.status(500).json({ message: "Failed to delete notification" });
  }
});

// Research endpoints
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// ទទួលបានគ្រប់ធាតុស្រាវជ្រាវរបស់អ្នកប្រើប្រាស់ - Get all research items for user
// អាចស្វែងរកតាម: ពាក្យស្រាវ, tag, ប្រភេទ, កាលបរិច្ឆេទ - Can filter by: search term, tag, type, date range
app.get("/api/research", verifyToken, async (req, res) => {
  try {
    console.log("Fetching research items for userId:", req.user?.userId);
    const { search, tag, type, dateFrom, dateTo } = req.query;
    
    // បង្កើត SQL query - Build SQL query
    // យកតេធាតុដែលមិនស្ថិតក្នុងធូ (is_trashed = FALSE) - Only get items not in trash
    let query = "SELECT * FROM research_items WHERE userId = ? AND (is_trashed = FALSE OR is_trashed IS NULL)";
    const params = [req.user.userId];
    
    // ប\u17d2\u179a\u179f\u17b7\u1793\u1794\u17be\u1798\u17b6\u1793\u1780\u17b6\u179a\u179f\u17d2\u179c\u17c2\u1784\u179a\u1780 - If there's a search term
    if (search) {
      query += " AND (title LIKE ? OR content LIKE ? OR tags LIKE ?)";
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }
    
    // ត\u179a\u1784\u178f\u17b6\u1798 tag - Filter by tag
    if (tag) {
      query += " AND tags LIKE ?";
      params.push(`%${tag}%`);
    }
    
    // ត\u179a\u1784\u178f\u17b6\u1798\u1794\u17d2\u179a\u1797\u17c1\u1791 - Filter by type
    if (type) {
      query += " AND type = ?";
      params.push(type);
    }
    
    // ត\u179a\u1784\u178f\u17b6\u1798\u1780\u17b6\u179b\u1794\u179a\u17b7\u1785\u17d2\u1786\u17c1\u1791 - Filter by date range
    if (dateFrom) {
      query += " AND createdAt >= ?";
      params.push(Number(dateFrom));
    }
    
    if (dateTo) {
      query += " AND createdAt <= ?";
      params.push(Number(dateTo));
    }
    
    // \u179a\u17c0\u1794\u1785\u17c6\u178e\u178f\u17cb\u178f\u17b6\u1798\u1780\u17b6\u179b\u1794\u179a\u17b7\u1785\u17d2\u1786\u17c1\u1791\u1785\u17bb\u1784\u1780\u17d2\u179a\u17c4\u1799\u1794\u17c6\u1795\u17bb\u178f - Sort by date (newest first)
    query += " ORDER BY createdAt DESC";
    console.log("Query:", query, "Params:", params);
    
    const [rows] = await pool.query(query, params);
    // \u1792\u17d2\u179c\u17be\u1794\u1785\u17d2\u1785\u17bb\u1794\u17d2\u1794\u1793\u17d2\u1793\u1797\u17b6\u1796 tags \u1796\u17b8 JSON \u1791\u17c5\u1787\u17b6 array - Convert tags from JSON to array
    const normalized = (rows || []).map((row) => ({
      ...row,
      tags: Array.isArray(row.tags) ? row.tags : row.tags ? JSON.parse(row.tags) : []
    }));
    res.json(normalized);
  } catch (error) {
    console.error("Failed to fetch research items", error);
    res.status(500).json({ message: "Failed to load research items", error: error.message });
  }
});

// បង្កើតគ្រប់ស្រាវជ្រាវថ្មី - Create new research item
app.post("/api/research", verifyToken, async (req, res) => {
  const { id, title, content, url, type, tags = [], summary = "", createdAt = Date.now() } = req.body || {};

  // ពិនិត្យធ្វៀប្រឡុកចំបាច់ - Validate required fields
  if (!id || !title || !content || !type) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  try {
    // បញ្ចូលគ្រប់ស្រាវជ្រាវទៅក្នុងមូលដ្ហានទិន្នន័យ - Insert research item into database
    await pool.execute(
      `INSERT INTO research_items (id, userId, title, content, url, type, tags, summary, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, req.user.userId, title, content, url || null, type, JSON.stringify(tags), summary, createdAt]
    );

    res.status(201).json({ id, title, content, url, type, tags, summary, createdAt });
  } catch (error) {
    console.error("Failed to insert research item", error);
    res.status(500).json({ message: "Failed to save research" });
  }
});

app.put("/api/research/:id", verifyToken, async (req, res) => {
  const { id } = req.params;
  const { title, content, url, type, tags = [], summary = "" } = req.body || {};

  if (!title || !content || !type) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  try {
    // Check ownership
    const [item] = await pool.query("SELECT userId FROM research_items WHERE id = ?", [id]);
    if (!item?.[0] || item[0].userId !== req.user.userId) {
      return res.status(403).json({ message: "Not authorized" });
    }

    await pool.execute(
      `UPDATE research_items SET title = ?, content = ?, url = ?, type = ?, tags = ?, summary = ? WHERE id = ?`,
      [title, content, url || null, type, JSON.stringify(tags), summary, id]
    );

    res.json({ id, title, content, url, type, tags, summary });
  } catch (error) {
    console.error("Failed to update research item", error);
    res.status(500).json({ message: "Failed to update research" });
  }
});

app.delete("/api/research/:id", verifyToken, async (req, res) => {
  const { id } = req.params;
  try {
    // Check ownership
    const [item] = await pool.query("SELECT userId FROM research_items WHERE id = ?", [id]);
    if (!item?.[0] || item[0].userId !== req.user.userId) {
      return res.status(403).json({ message: "Not authorized" });
    }

    await pool.execute("DELETE FROM research_items WHERE id = ?", [id]);
    res.status(204).send();
  } catch (error) {
    console.error("Failed to delete research item", error);
    res.status(500).json({ message: "Failed to delete research" });
  }
});

// Trash endpoints
app.get("/api/research/trash", verifyToken, async (req, res) => {
  try {
    const [items] = await pool.query(
      "SELECT * FROM research_items WHERE userId = ? AND is_trashed = TRUE ORDER BY createdAt DESC",
      [req.user.userId]
    );
    const parsed = items.map(item => ({
      ...item,
      tags: typeof item.tags === 'string' ? JSON.parse(item.tags) : item.tags
    }));
    res.json(parsed);
  } catch (error) {
    console.error("Failed to fetch trashed items", error);
    res.status(500).json({ message: "Failed to fetch trashed items" });
  }
});

app.put("/api/research/:id/trash", verifyToken, async (req, res) => {
  const { id } = req.params;
  try {
    // Check ownership
    const [item] = await pool.query("SELECT userId FROM research_items WHERE id = ?", [id]);
    if (!item?.[0] || item[0].userId !== req.user.userId) {
      return res.status(403).json({ message: "Not authorized" });
    }

    await pool.execute("UPDATE research_items SET is_trashed = TRUE WHERE id = ?", [id]);
    res.json({ message: "Item moved to trash" });
  } catch (error) {
    console.error("Failed to move item to trash", error);
    res.status(500).json({ message: "Failed to move to trash" });
  }
});

app.put("/api/research/:id/restore", verifyToken, async (req, res) => {
  const { id } = req.params;
  try {
    // Check ownership
    const [item] = await pool.query("SELECT userId FROM research_items WHERE id = ?", [id]);
    if (!item?.[0] || item[0].userId !== req.user.userId) {
      return res.status(403).json({ message: "Not authorized" });
    }

    await pool.execute("UPDATE research_items SET is_trashed = FALSE WHERE id = ?", [id]);
    res.json({ message: "Item restored" });
  } catch (error) {
    console.error("Failed to restore item", error);
    res.status(500).json({ message: "Failed to restore item" });
  }
});

const start = async () => {
  try {
    await ensureTable();
    app.listen(PORT, () => {
      console.log(`API running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Unable to start server", error);
    process.exit(1);
  }
};

start();
