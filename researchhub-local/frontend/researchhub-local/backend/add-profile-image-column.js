import "dotenv/config";
import { createPool } from "mysql2/promise";

const DB_CONFIG = {
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "researchhub",
  connectionLimit: 10
};

async function addProfileImageColumn() {
  const pool = createPool(DB_CONFIG);
  
  try {
    console.log("Checking if profile_image column exists...");
    
    // Check if column already exists
    const [columns] = await pool.query(
      "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = 'profile_image'",
      [DB_CONFIG.database]
    );
    
    if (columns.length > 0) {
      console.log("✅ profile_image column already exists!");
      return;
    }
    
    // Add the column
    console.log("Adding profile_image column to users table...");
    await pool.query("ALTER TABLE users ADD COLUMN profile_image TEXT AFTER role");
    console.log("✅ Successfully added profile_image column!");
    
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

addProfileImageColumn();
