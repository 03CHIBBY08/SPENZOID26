# Spenzoid - AI Finance Buddy

## Overview

Spenzoid is a full-stack personal finance management application that combines expense tracking, budgeting, AI-powered financial advice, and gamified learning. The application features a React frontend with shadcn/ui components, a Node.js/Express backend, PostgreSQL database with Drizzle ORM, and session-based authentication. The system is designed to help users manage their finances through intelligent insights, personalized recommendations, and engaging educational content.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Components**: shadcn/ui component library with Radix UI primitives
- **Styling**: Tailwind CSS with custom orange/white/black color scheme
- **State Management**: TanStack React Query for server state and caching
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation
- **Charts**: Recharts for data visualization (pie charts, bar charts)

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful API endpoints with structured error handling
- **Middleware**: Custom logging, JSON parsing, CORS handling
- **Development**: Hot reloading with tsx for development server

### Authentication System
- **Provider**: Session-based authentication
- **Session Management**: Express sessions with PostgreSQL storage
- **Strategy**: Simple session middleware with demo user support
- **Security**: HTTP-only cookies, secure session configuration

### Database Design
- **Database**: PostgreSQL with Neon serverless
- **ORM**: Drizzle ORM with type-safe schema definitions
- **Schema Structure**:
  - Users table with profile information, points, streaks
  - Expenses table with categorization and notes
  - Goals table for financial objectives
  - Badges and UserBadges for gamification
  - Learning modules and progress tracking
  - Sessions table for authentication storage

### Data Layer
- **Repository Pattern**: Centralized storage interface with comprehensive CRUD operations
- **Type Safety**: Full TypeScript integration with Drizzle schema types
- **Validation**: Zod schemas for runtime type checking and API validation
- **Query Optimization**: Efficient joins and aggregations for analytics

### Application Structure
- **Monorepo Layout**: Shared types between client and server
- **Component Organization**: Feature-based component structure with reusable UI components
- **Page Structure**: Route-based page components with authentication guards
- **Asset Management**: Vite-based asset handling with path aliases

### Gamification System
- **Points System**: User actions reward points for engagement
- **Badges**: Achievement system with various financial milestones
- **Streaks**: Daily activity tracking for habit formation
- **Leaderboards**: Social comparison features for motivation
- **Learning Modules**: Progressive educational content with difficulty levels

### AI Integration Framework
- **Chat Interface**: Conversational UI for financial advice
- **Placeholder Architecture**: Extensible design for future AI model integration
- **Context Management**: User expense data analysis for personalized recommendations
- **Response Handling**: Structured AI response processing and display

## External Dependencies

### Core Framework Dependencies
- **@neondatabase/serverless**: PostgreSQL database connectivity
- **drizzle-orm**: Type-safe database ORM with migration support
- **express**: Web application framework with middleware ecosystem
- **react**: Frontend UI library with hooks and modern features
- **@tanstack/react-query**: Server state management and caching

### UI and Styling
- **@radix-ui/***: Comprehensive accessible UI component primitives
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: Type-safe component variant handling
- **recharts**: Declarative chart library for data visualization

### Authentication and Security
- **express-session**: Session management middleware
- **connect-pg-simple**: PostgreSQL session store

### Development and Build Tools
- **vite**: Fast build tool and development server
- **typescript**: Static type checking and compilation
- **tsx**: TypeScript execution for development
- **esbuild**: Fast JavaScript bundler for production

### Form and Validation
- **react-hook-form**: Performant form library with validation
- **@hookform/resolvers**: Integration with validation libraries
- **zod**: Runtime type validation and schema definition

### Utilities and Helpers
- **date-fns**: Date manipulation and formatting
- **clsx**: Conditional className utility
- **wouter**: Minimalist routing library
- **memoizee**: Function memoization for performance optimization