# React + Vite + TypeScript Application

## Project Type
- **Framework**: React 18 with Vite
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS
- **State Management**: Zustand (global), React Query (server)
- **Routing**: React Router DOM v6
- **Testing**: Vitest + Testing Library
- **Code Quality**: ESLint + Prettier + Husky

## Architecture
- Feature-based folder structure
- Path aliases for clean imports (@/, @components, @hooks, etc.)
- Centralized API layer with Axios
- Form handling with React Hook Form + Zod

## Development Commands
- `npm run dev` - Start development server (port 3000)
- `npm run build` - Production build
- `npm run lint` - Run ESLint
- `npm run format` - Format with Prettier
- `npm run test` - Run Vitest tests

## Coding Standards
- Functional components only (no class components)
- Use Tailwind CSS (no inline styles)
- All API calls through centralized axios client
- TypeScript types for all components and functions
- JSDoc comments for complex functions
