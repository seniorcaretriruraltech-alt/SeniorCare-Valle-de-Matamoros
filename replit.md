# SeniorCare - Aplicación Web para Personas Mayores

## Overview

SeniorCare is a comprehensive Spanish-language web application designed specifically for elderly users, featuring accessibility-focused design and GDPR-compliant user management. The application provides essential digital services including reminders, memory games, personal photo galleries, and AI-powered chat assistance. Built with a kiosk mode for tablet use in community centers and personal mode for individual devices, the system emphasizes large fonts, high contrast, and simplified navigation patterns optimized for senior users.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for development
- **UI Library**: Shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom accessibility-focused design system
- **State Management**: TanStack Query for server state, React hooks for local state
- **Routing**: Wouter for lightweight client-side routing
- **Design System**: Material Design principles adapted for elderly users with larger touch targets, high contrast colors, and simplified interactions

### Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Authentication**: JWT-based authentication with role-based access control (admin, elderly user, family member, municipal staff)
- **File Storage**: Google Cloud Storage integration for media files with presigned URL uploads
- **Video Processing**: FFmpeg integration for thumbnail generation and media optimization

### Data Storage Solutions
- **Primary Database**: PostgreSQL hosted on Neon with connection pooling
- **Schema Management**: Drizzle ORM with TypeScript schema definitions
- **File Storage**: Google Cloud Storage with ACL-based access control
- **Session Management**: Express sessions with 10-15 minute inactivity timeout for security

### Authentication and Authorization
- **Multi-role System**: Administrators, elderly users, authorized family members, and municipal staff
- **Kiosk Mode**: Password-free user selection for tablet deployments in community centers
- **Personal Mode**: Standard login for mobile and desktop devices
- **GDPR Compliance**: Granular consent management with three checkboxes (privacy policy acceptance, family data sharing, municipal data sharing)
- **Consent Revocation**: Manual consent withdrawal through user settings

### External Dependencies
- **Google Cloud Storage**: Media file storage and serving with access control
- **OpenAI API**: Chat assistant functionality for elderly user support
- **Neon Database**: Managed PostgreSQL hosting with serverless scaling
- **Google Fonts**: Inter font family for enhanced readability

### Key Features
- **Accessibility First**: Large fonts (18-20px base), high contrast themes, voice assistance integration
- **Modular Design**: Reminders management, memory games, personal photo galleries, metrics dashboard
- **Multi-language Support**: Spanish-first design with accessibility considerations
- **Responsive Layout**: Optimized for tablets in kiosk mode and personal devices
- **Media Management**: Photo, video, and audio file upload with automatic thumbnail generation
- **Activity Tracking**: User engagement metrics and reminder completion statistics