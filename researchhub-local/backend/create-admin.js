import "dotenv/config";
import { createPool } from "mysql2/promise";
import crypto from "crypto";

const pool = createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "researchhub",
});

const hashPassword = (password) => crypto.createHash("sha256").update(password).digest("hex");

async function createAdmin() {
  try {
    const adminEmail = "admin@researchhub.com";
    const adminPassword = "admin123";
    const userId = "00000000-0000-0000-0000-000000000001";
    const hashedPassword = hashPassword(adminPassword);

    // Check if admin already exists
    const [existing] = await pool.query("SELECT * FROM users WHERE email = ?", [adminEmail]);
    
    if (existing.length > 0) {
      // Update existing user to admin
      await pool.execute("UPDATE users SET role = 'admin', password = ? WHERE email = ?", [hashedPassword, adminEmail]);
      console.log("✅ Existing user updated to admin role!");
    } else {
      // Create new admin user
      await pool.execute(
        "INSERT INTO users (id, email, password, role, createdAt) VALUES (?, ?, ?, ?, ?)",
        [userId, adminEmail, hashedPassword, "admin", Date.now()]
      );
      console.log("✅ Admin account created successfully!");
    }

    console.log("\n📧 Admin Login Credentials:");
    console.log("   Email:    admin@researchhub.com");
    console.log("   Password: admin123");
    console.log("\n⚠️  Please change this password after first login!\n");

    // Show all admins
    const [admins] = await pool.query("SELECT email, role, createdAt FROM users WHERE role = 'admin'");
    console.log("Current admin users:");
    console.table(admins);

    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error("❌ Error creating admin:", error.message);
    await pool.end();
    process.exit(1);
  }
}

createAdmin();
