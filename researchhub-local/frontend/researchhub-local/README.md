<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# ResearchHub - Full-Stack Research Management Platform

A modern, multilingual (English/Khmer/Vietnamese) research management system with user authentication, role-based access control, and admin dashboard.

## ✨ Features

### 👤 User Features
- 📝 Create, read, update, and delete research items
- ✍️ **Rich Markdown Editor** - Format text with bold, italic, headers, code blocks, lists, and more
- 🔍 **Advanced Search & Filters** - Search by title with powerful filters:
  - Filter by tags, type, and date range
  - Works across Articles, Papers, Snippets, and Links
  - Smart filter badges show active filters
- 📊 **Enhanced Dashboard** with data visualization:
  - 📈 **Pie Chart** - Distribution of items by type
  - 📊 **Bar Chart** - Items created in last 7 days
  - ⚡ **Quick Actions** - Fast add buttons for each type
  - 📄 **Recent Items** - Paginated view (5 items per page) with thumbnails
- 🖼️ **Smart Thumbnails** - Automatically extracts and displays first image from content
- 🎨 Dark mode / Light mode support
- 🌍 **Multilingual interface** (English, Khmer & Vietnamese) with language selection on login
- 👤 User profile management with custom profile images
- 🔐 Secure email-based authentication with auto-logout (10 minutes inactivity)
- 🎉 **Welcome Popup** - Personalized greeting in selected language after successful login
- 🖼️ Profile image upload (supports up to 2MB images)
- 🔎 Title-based search in Articles, Papers, Snippets, and Links sections
- 🗑️ **Trash/Recycle Bin** with database persistence:
  - Move items to trash instead of permanent deletion
  - Restore items from trash
  - Bulk select and delete multiple items
  - Advanced trash filters (type, tags, date range)
  - Permanent delete when ready
- 🔔 **Real-time Notifications** - Password change requests and approvals
- 🔑 **Password Change Requests** - Users can request password changes that require admin approval

### 👨‍💼 Admin Features
- 👥 View all registered users with **mobile-friendly card layout**
- 🔑 Change user passwords
- 🗑️ Delete user accounts
- 📊 User statistics dashboard
- 🛡️ Role-based access control
- ✅ **Approve/Reject Password Change Requests**
- 📱 **Responsive Design** - Optimized for mobile, tablet, and desktop
- 🔔 Notification system for password requests
- 👤 Create additional admin accounts

## 🛠️ Tech Stack

**Frontend:**
- React 19 with TypeScript
- Vite for fast development
- Tailwind CSS for styling
- React Context API for state management
- Recharts for data visualization
- @uiw/react-md-editor for Markdown editing

**Backend:**
- Express.js
- MySQL 8.0+
- JWT authentication
- SHA-256 password hashing (use bcrypt in production)

**Languages:** English, Khmer (ខ្មែរ) & Vietnamese (Tiếng Việt)

## 📋 Prerequisites

- Node.js (LTS version recommended)
- MySQL 8.0 or higher
- npm or yarn package manager

## 🚀 Installation & Setup

### Backend Setup

1. **Navigate to backend directory:**
   ```bash
   cd backend
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env file with your MySQL credentials:
   # DB_HOST=localhost
   # DB_PORT=3306
   # DB_USER=root
   # DB_PASSWORD=your_password
   # DB_NAME=researchhub
   ```

3. **Create database:**
   ```bash
   mysql -u root -p
   # Inside MySQL:
   CREATE DATABASE IF NOT EXISTS researchhub;
   # Tables will be created automatically by the backend
   ```

4. **Start the API server:**
   ```bash
   npm start
   # Server will run on http://localhost:4000
   ```

### Frontend Setup

1. **Navigate to frontend directory:**
   ```bash
   cd frontend
   npm install
   ```

2. **(Optional) Configure API URL:**
   Create `frontend/.env.local`:
   ```
   VITE_API_URL=http://localhost:4000
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

3. **Start development server:**
   ```bash
   npm run dev
   # Frontend will run on http://localhost:5173
   ```

## 🔐 Creating Admin Account

### Quick Method (Recommended)

Run the admin creation script:
```bash
cd backend
node create-admin.js
```

This creates:
- **Email:** `admin@researchhub.com`
- **Password:** `admin123`

### Manual Method

1. Register a user account through the UI
2. Connect to MySQL:
   ```bash
   mysql -u root -p researchhub
   ```
3. Make the user an admin:
   ```sql
   UPDATE users SET role = 'admin' WHERE email = 'your-email@example.com';
   ```
4. Logout and login again - you'll be redirected to the Admin Dashboard

⚠️ **Important:** Change the default password immediately after first login!

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` – Register new user
- `POST /api/auth/login` – Login user (returns JWT token)

### Research Items (Requires Authentication)
- `GET /api/research` – Get user's research items (excludes trashed items)
- `POST /api/research` – Create new research item
- `PUT /api/research/:id` – Update research item
- `DELETE /api/research/:id` – Delete research item (moved to trash)

### Trash Management (Requires Authentication)
- `GET /api/research/trash` – Get user's trashed items
- `PUT /api/research/:id/trash` – Move item to trash
- `PUT /api/research/:id/restore` – Restore item from trash
- `DELETE /api/research/:id` – Permanently delete item

### User Profile (Requires Authentication)
- `GET /api/user/profile` – Get current user profile data
- `PUT /api/user/profile` – Update user profile image (base64 encoded)

### Admin Only (Requires Admin Role)
- `GET /api/admin/users` – List all users
- `PUT /api/admin/users/:id/password` – Change user password
- `DELETE /api/admin/users/:id` – Delete user account

## 🎯 User Workflow

1. **Register** with email and password
2. **Login** to access your research dashboard
3. **View Dashboard** - See statistics, charts, and use quick actions to add items
4. **Quick Actions** - Click type-specific buttons to quickly add Articles, Papers, Snippets, or Links
5. **Upload Profile Image** (optional) - max 2MB
6. **Create** research items with Markdown editor
   - Format text with **bold**, *italic*, headers
   - Add code blocks with syntax highlighting
   - Create lists, links, and blockquotes
   - Insert images (first image becomes thumbnail)
7. **Browse Items** with smart features:
   - View attractive cards with thumbnails
   - Paginated Recent Items (5 per page)
   - Search by title in each category
   - Apply advanced filters (tags, date range)
8. **Organize** with tags and categories
9. **Manage** deleted items:
   - Items moved to Trash instead of permanent deletion
   - Restore items from Trash
   - Select multiple items for bulk operations
   - Permanently delete when ready
10. **Security** - Auto-logout after 10 minutes of inactivity
11. **Customize** - Switch between dark/light mode, change language

## 👨‍💼 Admin Workflow

1. **Login** with admin credentials
2. **View** all users on the dashboard
3. **Manage** users (change passwords, delete accounts)
4. **Monitor** user statistics

## 🌐 Deployment

### Frontend Deployment

```bash
cd frontend
npm run build
# Upload 'dist' folder to your hosting (Vercel, Netlify, etc.)
```

### Backend Deployment

1. Deploy to a VPS/Server (DigitalOcean, AWS, etc.)
2. Install Node.js and MySQL
3. Clone the repository
4. Set environment variables in `.env`
5. Run `npm install && npm start`
6. Set `VITE_API_URL` in frontend to your backend URL

Example backend URL configuration:
```
VITE_API_URL=https://api.yourdomain.com
```

## 📝 Research Item Types

- **ARTICLE** - Blog posts and articles
- **PAPER** - Academic papers
- **SNIPPET** - Code snippets and references
- **LINK** - External links and resources

## 🔐 Security Notes

- ✅ JWT-based authentication
- ✅ Password hashing with SHA-256
- ✅ Role-based access control
- ✅ Auto-logout after 10 minutes of inactivity
- ✅ Session activity monitoring
- ✅ Database-backed trash system
- ⚠️ **TODO:** Upgrade to bcrypt for password hashing
- ⚠️ **TODO:** Add token expiration and refresh tokens
- ⚠️ **TODO:** Add HTTPS enforcement

## 🐛 Troubleshooting

### Database Migration for Existing Users

If you're upgrading from an older version, you may need to add the profile_image column:

```bash
cd backend
node add-profile-image-column.js
```

### Backend won't start
- Check MySQL is running: `mysql -u root -p`
- Verify `.env` database credentials
- Check port 4000 is not in use

### Frontend can't connect to backend
- Verify backend is running on `http://localhost:4000`
- Check `VITE_API_URL` in `.env.local`
- Clear browser cache and restart dev server

### Admin features not working
- Verify user has `role = 'admin'` in database
- Logout and login again to refresh token
- Check browser console for errors

## 📚 Project Structure

```
researchhub-local/
├── backend/
│   ├── server.js          # Express server & API routes
│   ├── create-admin.js    # Admin account creation script
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── pages/         # Page components (Login, Profile, Admin)
│   │   ├── components/    # Reusable components
│   │   ├── contexts/      # React Context (Auth)
│   │   └── App.tsx        # Main app component
│   └── package.json
└── README.md
```

## 📄 License

MIT License - Feel free to use and modify
