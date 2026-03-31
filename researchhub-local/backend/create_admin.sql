USE researchhub;

-- Create admin account
-- Email: admin@researchhub.com
-- Password: admin123
-- Note: Password is hashed using SHA-256

INSERT INTO users (id, email, password, role, createdAt) 
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'admin@researchhub.com',
  '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9',
  'admin',
  UNIX_TIMESTAMP(NOW()) * 1000
)
ON DUPLICATE KEY UPDATE 
  role = 'admin';

SELECT 'Admin account created successfully!' AS message;
SELECT email, role FROM users WHERE role = 'admin';
