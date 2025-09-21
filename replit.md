# Overview

TunePlay is a professional-grade guitar and bass tuner application built as a web-based Progressive Web App (PWA). The application focuses on providing ultra-low-latency, high-precision tuning capabilities with real-time pitch detection. It features a modern, accessible UI built with React and shadcn/ui components, emphasizing privacy-first audio processing where all audio stays on-device.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript for type safety and modern development practices
- **Routing**: Wouter for lightweight client-side routing
- **UI Components**: shadcn/ui component library built on Radix UI primitives for accessibility
- **Styling**: Tailwind CSS with custom CSS variables for theming, supporting both light and dark modes
- **State Management**: React hooks (useState, useEffect, useRef) for local state and TanStack Query for server state
- **Build Tool**: Vite for fast development and optimized production builds

## Audio Processing Architecture
- **Audio Input**: Web Audio API with MediaDevices.getUserMedia for microphone access
- **Real-time Processing**: AudioContext with AnalyserNode for frequency analysis
- **Pitch Detection**: Custom pitch detection algorithms using FFT analysis
- **Audio Configuration**: Optimized for low-latency with 44.1kHz sample rate, disabled echo cancellation and noise suppression
- **Privacy-First**: All audio processing happens client-side with no data transmission

## Component Structure
- **Tuner Components**: Modular tuner interface with separate components for note display, tuning meter, precision display, string selector, and settings
- **Custom Hooks**: Specialized hooks for audio processing, pitch detection, and tuner settings management
- **Responsive Design**: Mobile-first approach with adaptive layouts for different screen sizes

## State Management Patterns
- **Local Storage**: Settings persistence using browser localStorage
- **Settings Management**: Centralized settings hook with automatic persistence
- **Audio State**: Real-time audio processing state managed through custom hooks
- **UI State**: Component-level state for modals, permissions, and user interactions

## Performance Optimizations
- **Audio Buffers**: Optimized buffer sizes (128-256 frames) for low-latency processing
- **Real-time Updates**: RequestAnimationFrame for smooth UI updates during pitch detection
- **Memory Management**: Proper cleanup of audio contexts and event listeners

# External Dependencies

## Core Framework Dependencies
- **React & ReactDOM**: Frontend framework and rendering
- **TypeScript**: Type safety and development tooling
- **Vite**: Build tool and development server

## UI and Styling
- **Tailwind CSS**: Utility-first CSS framework
- **Radix UI**: Accessible component primitives (@radix-ui/react-*)
- **Lucide React**: Icon library
- **shadcn/ui**: Pre-built component library

## Audio Processing
- **Web Audio API**: Native browser audio processing (no external dependencies)
- **MediaDevices API**: Microphone access and audio stream management

## State Management and Data
- **TanStack Query**: Server state management and caching
- **Wouter**: Lightweight routing solution
- **React Hook Form**: Form handling and validation
- **Zod**: Runtime type validation

## Development and Build Tools
- **ESBuild**: Fast JavaScript bundler for production
- **PostCSS & Autoprefixer**: CSS processing and vendor prefixing
- **TSX**: TypeScript execution for development server

## Database and Backend (Configured but not actively used)
- **Drizzle ORM**: Database query builder and migrations
- **PostgreSQL**: Database system (via @neondatabase/serverless)
- **Express.js**: Backend server framework (minimal setup for potential future features)

## Utility Libraries
- **Class Variance Authority**: Component variant management
- **clsx & tailwind-merge**: CSS class composition utilities
- **date-fns**: Date manipulation and formatting

The application is designed as a client-side-first tuner with a minimal backend setup that could be extended for future features like user accounts or cloud settings sync. The current focus is entirely on client-side audio processing for maximum privacy and performance.