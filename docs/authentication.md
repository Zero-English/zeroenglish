# Technical Design Document: [Zero English / Authentication]

**Author** : Md. Mahir Asef onbehalf of Zero English Team.

**Date** : 12-27-2026

**Target Audience**: New developer who want to contribute to this project.

## Introduction

This Technical Design Document explain the authentication procedure of Zero English.

## Key Files

File path, then one line on what it does.

- `src/app/api/auth/[...nextauth]/route.ts`: Handles all requests at `/api/auth/[...nextauth]` and redirects failed OAuthCallback Sign in Error.
- `src/app/api/v1/auth/logout/route.ts`: Logsout the user by removing all the cookies.
- `src/lib/auth.ts`: Defines NextAuthOptions and connects PrismaAdapter.
- `src/lib/site-domains.ts`: Lists allowed site hosts and origins.
- `src/services/auth.service.ts`: Handles logout user response structure.
- `src/types/next-auth.d.ts`: Defines what data we want in our Session and JWT tokens.

## Considerations

### Operational Readiness Considerations

The operational readiness of my feature can be measured by successfully executing the integration tests in the `src/tests/integration/app/api/auth` and `src/tests/integration/app/api/v1/auth` folder.

## Proposed Design

### Solution

This project implements a standard NextAuth authentication system with only Google OAuth provider.

### System Architecture

Architecture of NextAuth authentication system with files.

```
NextAuth
   ├── next-auth.d.ts
   ├── NextAuthOptions ──────┬─► providers [ ] (CredentialProvider: Google OAuth)
   ├── [...nextauth]         ├─► callbacks (jwt, session)
   ├── register              |─► pages
   └── proxy                 |─► Session (Strategy, MaxAge)
                             └─► Secret
```

### Data Model

Describe how the data is stored. This could include a description of the database schema or a json.

### Interface / API Definitions

Describe how the various components talk to each other. For example, if there are REST endpoints, describe the endpoint URL and the format of the data and parameters used.

### Business Logic

If the design requires any non-trivial algorithms or logic, describe them.

### Migration Strategy

If the design incurs non-backwards-compatible changes to an existing system, describe the process whereby entities that depend on the system are going to migrate to the new design.

### Work Required

Include a high level breakdown of the work required to implement your proposed solution, including t-shirt size estimates (S, M, XL) where appropriate. Also, specifically call out if this solution requires resources from other teams to be completed (away teams, dependencies etc.)

### Work Sequence

Include a high-level work sequence— what portions of this project need to be code-complete and merged into a release branch before

### High-level Test Plan

At a high level, describe how your chosen solution should be tested.

Work with the QA team to set up a demo, PR party, and QA schedule.

### Deployment Sequence

If a user story in the epic is dependent on another user story's deployment, please list that sequence here. Also, if a migration needs to occur for this project, work with Ops to schedule that in advance of the user story deployment sequence.

Create a new Launch Checklist for your project on the day of the launch.