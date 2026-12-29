# Technical Design Document: [Zero English / Authentication]

**Author** : Md. Mahir Asef onbehalf of Zero English Team.

**Date** : 12-27-2026

## Introduction

This Technical Design Document explain the authentication procedure of Zero English.

## Key Files

File path, then one line on what it does.

- `src/app/api/auth/[...nextauth]/route.ts`: Handles all requests at `/api/auth/[...nextauth]` and redirects failed OAuthCallback Sign in Error.
- `src/app/api/v1/auth/logout/route.ts`: Logsout the user by removing all the cookies.
- `src/lib/auth.ts`: Configures NextAuth.
- `src/lib/site-domains.ts`: Lists allowed site hosts and origins.
- `src/services/auth.service.ts`: Handles logout user response structure.

## Considerations

### Operational Readiness Considerations

The operational readiness of my feature can be measured by successfully executing the integration tests in the `src/tests/integration/app/api/auth` and `src/tests/integration/app/api/v1/auth` folder.

### Open Questions

If there are any risks or unknowns, list them here. Also if there is additional research to be done, mention that as well. Are there any considerations which could impact your design for which you do not currently have answers? How are you going to get answers? Will any required team members be loaned to other teams during the time slated for implementation? Are all of the required dependencies available in all the regions you need them? What are the one way doors, and are we sure we want to go through them?

### Cross-Region Considerations

If applicable, how does your solution optimize or is your solution compatible with cross-region requirements. This includes data transfer costs between regions, availability of the service in different data centers, latency issues, etc.

## Proposed Design

### Solution

A brief, high-level description of the solution. The following sections will go into more detail.

### System Architecture

If the design consists of a collaboration between multiple large-scale components, list those components here — or better, include a diagram.

### Data Model

Describe how the data is stored. This could include a description of the database schema or a json.

If separate people are handling the FE / BE, communication is key. Arrange for an early-in-project meeting to agree on request/response formats (with maybe an additional ticket to hold the data returned to the FE & the endpoint, to surface that information/possible conversation sooner).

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

## Impact

Describe the potential impacts of the design on overall performance, security, and other aspects of the system.

### Cost Analysis

A high level analysis of the costs that will be incurred in running your chosen solution on a day-to-day basis.

### Cross-Region Considerations

If applicable, how does your solution optimize or is compatible with cross-region requirements? This includes data transfer costs between regions, availability of the service in different data centers, latency issues, etc.

## Alternatives

What alternatives have you considered and discarded? Why don’t these work?

## Looking into the Future

What do you see as the next steps of this project? What are the next iterations? Any Nice to Haves that need to be discussed?
