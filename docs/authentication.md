# Authentication in Zero English

## Overview

NextAuth is used with Google Auth Platform for authentication of Zero English.

## Key Files

File path, then one line on what it does.

- `src/app/api/auth/[...nextauth]/route.ts`:
- `src/app/api/v1/auth/logout/route.ts`: Logsout the user by removing all the cookies.
- `src/lib/auth.ts`: Configures NextAuth.
- `src/lib/site-domains.ts`: Lists allowed site hosts and origins.
- `src/services/auth.service.ts`: Handles logout user response structure.

## Sign-in flow

```mermaid
sequenceDiagram
    User->>App: Submits sign-in
    App->>NextAuth: Verify identity
    NextAuth->>Database: Find user
    NextAuth-->>User: Session cookie
```

## Sessions

JWT or database sessions? What's stored? When do they expire?

## Roles and access

Who can do what, and where in the code it's checked.

## Database

Auth-related tables and how they relate.

## Setup

All the required environment variables are listed in the `.env.example` file and just run the following command to run the app.
```bash
npm ci
npm run dev
```

## Decisions and limitations

Why you chose this approach, and what you'd improve.
