# Overview

This is a full-stack expense splitting application similar to Splitwise, built with a modern React frontend and Express.js backend. The application allows users to manage group expenses by adding members, tracking expenses, and calculating settlements between users. The frontend is built using React with TypeScript, shadcn/ui components, and TailwindCSS for styling. The backend uses Express.js with TypeScript and is configured for PostgreSQL database integration using Drizzle ORM.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite as the build tool
- **UI Components**: shadcn/ui component library with Radix UI primitives for accessibility
- **Styling**: TailwindCSS with custom CSS variables for theming support
- **State Management**: Local React state with localStorage for data persistence
- **Routing**: Wouter for lightweight client-side routing
- **Data Fetching**: TanStack Query (React Query) for server state management
- **Form Handling**: React Hook Form with Zod validation using @hookform/resolvers

## Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Development**: Hot reload setup with Vite integration for development mode
- **API Design**: RESTful API structure with /api prefix routing
- **Error Handling**: Centralized error handling middleware
- **Build System**: ESBuild for production builds with Node.js targeting

## Data Storage Solutions
- **Primary Database**: PostgreSQL configured through Neon Database serverless
- **ORM**: Drizzle ORM with drizzle-kit for migrations and schema management
- **Local Storage**: Browser localStorage for client-side data persistence of members, expenses, and settlements
- **Session Management**: connect-pg-simple for PostgreSQL-backed session storage

## Authentication and Authorization
- **Session Management**: Express sessions with PostgreSQL session store
- **User Schema**: Basic user model with username/password authentication
- **Validation**: Zod schemas for runtime type validation on both client and server

## External Dependencies
- **Database**: Neon Database serverless PostgreSQL
- **UI Library**: Radix UI primitives for accessible components
- **Styling**: TailwindCSS with Google Fonts (Inter, DM Sans, Fira Code, Geist Mono, Architects Daughter)
- **Icons**: Lucide React for consistent iconography
- **Development Tools**: Replit-specific plugins for development environment integration
- **Form Validation**: Zod for schema validation across frontend and backend
- **Date Handling**: date-fns for date manipulation and formatting