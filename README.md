# Time Management System - AI-Powered Scheduling

A terminal-themed time management application with AI-powered schedule optimization, built with Next.js, TypeScript, and PostgreSQL.

## 🚀 Features

- **Terminal Aesthetic**: Retro green terminal theme with ASCII art
- **Authentication System**: Secure user registration and login
- **AI-Ready Architecture**: Foundation for AI agents and optimization
- **Real-time Updates**: Built for real-time schedule changes
- **Mobile Responsive**: Works on all devices

## 🛠️ Tech Stack

- **Frontend**: Next.js 15.5.2, React 19, TypeScript
- **Styling**: Tailwind CSS v4, Terminal theme
- **Database**: PostgreSQL 15 with Prisma ORM
- **Authentication**: NextAuth.js v4
- **State Management**: Zustand
- **Testing**: Jest, React Testing Library

## 📋 Prerequisites

- Node.js 20+ (tested with v22.18.0)
- PostgreSQL 15+
- Redis (optional, for future caching)
- Git

## 🔧 Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd time-managment-app
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up PostgreSQL database**
```bash
# Create a new database
createdb time_management_db
```

4. **Configure environment variables**
```bash
# Copy the example env file
cp .env.example .env

# Edit .env with your database credentials
DATABASE_URL="postgresql://YOUR_USERNAME@localhost:5432/time_management_db?schema=public"
NEXTAUTH_SECRET="generate-a-secure-secret-key"
NEXTAUTH_URL="http://localhost:3000"
```

5. **Initialize the database**
```bash
# Push the Prisma schema to database
npx prisma db push

# Generate Prisma client
npx prisma generate
```

6. **Run the development server**
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the application.

## 🎮 Available Scripts

```bash
npm run dev        # Start development server
npm run build      # Build for production
npm run start      # Start production server
npm run lint       # Run ESLint
npm test          # Run tests
npm test:watch    # Run tests in watch mode
npm test:coverage # Run tests with coverage
```

## 🏗️ Project Structure

```
time-managment-app/
├── src/
│   ├── app/              # Next.js app router pages
│   │   ├── api/          # API routes
│   │   ├── auth/         # Authentication pages
│   │   └── dashboard/    # Protected dashboard
│   ├── components/       # React components
│   ├── lib/             # Utilities and configurations
│   └── types/           # TypeScript type definitions
├── prisma/              # Database schema
├── progress-tracking/   # Sprint planning and tracking
└── docs/               # Technical documentation
```

## 🔐 Authentication

The app includes a complete authentication system:

1. **Register**: Create account at `/auth/register`
2. **Login**: Sign in at `/auth/login`
3. **Dashboard**: Protected route at `/dashboard`

## 🎨 Terminal Theme

The application features a custom terminal aesthetic with:
- Green color palette (malachite, sea-green, pakistan-green)
- JetBrains Mono font
- ASCII art headers
- Terminal-style command prompts
- Animated cursor effects

## 🧪 Testing

Run the test suite:
```bash
# Run all tests
npm test

# Run with coverage
npm test:coverage

# Watch mode for development
npm test:watch
```

## 📦 Building for Production

```bash
# Create production build
npm run build

# Start production server
npm run start
```

## 🚢 Deployment

The app is configured for deployment on Vercel:

1. Push to GitHub
2. Connect repository to Vercel
3. Configure environment variables
4. Deploy

## 📈 Sprint Progress

Current Status: **Sprint 01 Complete** ✅

- [x] Development environment setup
- [x] Next.js project initialization
- [x] Terminal theme implementation
- [x] Database setup with Prisma
- [x] Authentication system
- [x] Git repository setup
- [x] Production build optimization
- [x] Testing framework

Next: Sprint 02 - AI Agents & Core Functionality

## 🤝 Contributing

This is a private project in active development. Sprint planning and task tracking available in `/progress-tracking`.

## 📝 License

Private - All rights reserved

## 🙏 Acknowledgments

- Built with Next.js and Tailwind CSS
- Terminal aesthetic inspired by classic Unix terminals
- AI-powered features coming in Sprint 02+

---

**Version**: 1.0.0-alpha
**Sprint**: 01 - Foundation Complete
**Status**: Development Active