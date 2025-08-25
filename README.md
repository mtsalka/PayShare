# Expense Splitting App

A full-stack expense splitting application similar to Splitwise, built with React and Express.js. The app allows users to manage group expenses by adding members, tracking expenses, and calculating optimized settlements between users.

## Features

- **Member Management**: Add and manage group members
- **Expense Tracking**: Record shared expenses with multiple participants
- **Smart Settlement Calculation**: Automatically calculates optimal payments to minimize transactions
- **Automatic Payment Marking**: When all settlements for an expense are resolved, the expense is automatically marked as paid
- **Persistent Storage**: PostgreSQL database for reliable data persistence
- **Real-time Updates**: Live updates using React Query for seamless user experience

## Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development and building
- **shadcn/ui** component library with Radix UI primitives
- **TailwindCSS** for styling
- **React Query (TanStack Query)** for server state management
- **React Hook Form** with Zod validation
- **Wouter** for lightweight routing

### Backend
- **Express.js** with TypeScript
- **PostgreSQL** database
- **Drizzle ORM** for type-safe database operations
- **Express sessions** for session management

## Getting Started

### Prerequisites
- Node.js (v18 or higher)
- PostgreSQL database

### Installation

1. Clone the repository:
```bash
git clone https://github.com/mtsalka/splitwise.git
cd splitwise
```

2. Install dependencies:
```bash
npm install
```

3. Set up your database:
   - Create a PostgreSQL database
   - Set the `DATABASE_URL` environment variable

4. Push the database schema:
```bash
npm run db:push
```

5. Start the development server:
```bash
npm run dev
```

The application will be available at `http://localhost:5000`

## Usage

1. **Add Members**: Start by adding the people who will be sharing expenses
2. **Create Expenses**: Record expenses and specify which members participated
3. **View Balances**: See who owes money to whom
4. **Settle Payments**: Mark settlements as paid when members settle their debts
5. **Automatic Updates**: Watch as expenses are automatically marked as paid when all related settlements are complete

## Project Structure

```
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/         # Application pages
│   │   ├── lib/           # Utilities and business logic
│   │   └── hooks/         # Custom React hooks
├── server/                # Express.js backend
│   ├── db.ts              # Database connection
│   ├── routes.ts          # API routes
│   └── storage.ts         # Data access layer
├── shared/                # Shared types and schemas
│   └── schema.ts          # Database schema definitions
└── package.json
```

## API Endpoints

- `GET /api/members` - Get all members
- `POST /api/members` - Create a new member
- `GET /api/expenses` - Get all expenses
- `POST /api/expenses` - Create a new expense
- `PUT /api/expenses/:id` - Update an expense
- `GET /api/settlements` - Get all settlements
- `POST /api/settlements` - Create a new settlement

## Key Features Explained

### Smart Settlement Algorithm
The app uses an optimization algorithm to minimize the number of transactions needed to settle all debts. Instead of everyone paying back individually, it calculates the most efficient payment flow.

### Automatic Expense Resolution
When all settlements related to a specific expense are marked as paid (meaning all member balances for that expense reach zero), the system automatically marks the expense as paid without manual intervention.

## Development

### Database Operations
- `npm run db:push` - Push schema changes to the database
- `npm run db:studio` - Open Drizzle Studio for database management

### Building for Production
```bash
npm run build
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is open source and available under the MIT License.