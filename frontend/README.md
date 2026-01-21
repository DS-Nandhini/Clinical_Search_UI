# React + Vite + TypeScript Lab Results Search Application

A production-ready React application for searching lab results from an Elasticsearch-powered backend.

## 🚀 Features

- **Advanced Search**: Search lab results by UHID, patient name, test name, parameter, and date range
- **Elasticsearch Integration**: Lightning-fast queries powered by Elasticsearch
- **Authentication**: Role-based authentication with Zustand state management
- **Responsive Design**: Mobile-first design with Tailwind CSS
- **Type Safety**: Full TypeScript support with strict mode
- **Testing**: Vitest with Testing Library for unit tests
- **Code Quality**: ESLint, Prettier, and Husky pre-commit hooks

## 📦 Tech Stack

- **Framework**: React 18 with Vite
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS
- **State Management**: Zustand (global), TanStack React Query (server)
- **Routing**: React Router DOM v6
- **Forms**: React Hook Form + Zod validation
- **HTTP Client**: Axios
- **Icons**: Lucide React
- **Testing**: Vitest + Testing Library

## 🛠️ Getting Started

### Prerequisites

- Node.js 18+ 
- npm 9+

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Run tests
npm run test
```

### Environment Variables

Create a `.env.local` file with:

```env
VITE_API_URL=http://localhost:5000
VITE_APP_NAME=Lab Results Search
VITE_APP_VERSION=1.0.0
```

## 📁 Project Structure

```
src/
├── api/              # API client and endpoints
│   ├── client.ts     # Axios instance with interceptors
│   └── endpoints/    # API endpoint definitions
├── assets/           # Static assets (images, icons)
├── components/       # Reusable UI components
│   ├── common/       # Button, Input, Card, etc.
│   └── layout/       # Header, Footer, MainLayout
├── features/         # Feature-based modules
│   ├── auth/         # Authentication feature
│   └── dashboard/    # Dashboard feature
├── hooks/            # Custom React hooks
├── pages/            # Page components
│   ├── Home/
│   ├── Login/
│   ├── Dashboard/
│   └── NotFound/
├── routes/           # Routing configuration
├── store/            # Zustand stores
├── styles/           # Global styles and Tailwind config
├── types/            # TypeScript type definitions
└── utils/            # Utility functions
```

## 🧪 Testing

```bash
# Run tests
npm run test

# Run tests with UI
npm run test:ui

# Run tests with coverage
npm run test:coverage
```

## 📝 Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server on port 3000 |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |
| `npm run lint:fix` | Fix ESLint errors |
| `npm run format` | Format code with Prettier |
| `npm run test` | Run Vitest tests |
| `npm run test:ui` | Run tests with UI |

## 🔧 Configuration Files

- `vite.config.ts` - Vite configuration with path aliases
- `tsconfig.json` - TypeScript configuration
- `tailwind.config.js` - Tailwind CSS configuration
- `.eslintrc.cjs` - ESLint configuration
- `.prettierrc` - Prettier configuration
- `vitest.config.ts` - Vitest configuration

## 🔗 API Integration

This frontend connects to a Flask backend that queries Elasticsearch for lab results. The API endpoints are:

- `GET /search` - Search lab results with filters
- `POST /search` - Search with form data
- `GET /health` - Health check endpoint

## 📄 License

MIT License
