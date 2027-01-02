# Technical Design Document: [Zero English / Authentication]

**Author** : Md. Mahir Asef on behalf of the Zero English Team.

**Date** : 12-27-2026

**Target Audience**: New developers who want to contribute to this project.

## Introduction

This Technical Design Document explains the authentication procedure of Zero English.

## Key Files

File path, then one line on what it does.

- `src/app/api/auth/[...nextauth]/route.ts`: Handles all requests at `/api/auth/[...nextauth]` and redirects failed OAuthCallback sign-in errors.
- `src/app/api/v1/auth/logout/route.ts`: Logs out the user by removing all the cookies.
- `src/lib/auth.ts`: Defines NextAuthOptions and connects PrismaAdapter.
- `src/lib/site-domains.ts`: Lists allowed site hosts and origins.
- `src/services/auth.service.ts`: Handles logout user response structure.
- `src/types/next-auth.d.ts`: Defines what data we want in our Session and JWT tokens.

## Considerations

### Operational Readiness Considerations

The operational readiness of my feature can be measured by successfully executing the integration tests in the `src/tests/integration/app/api/auth` and `src/tests/integration/app/api/v1/auth` folders.

## Proposed Design

### Solution

This project implements a standard NextAuth authentication system with only the Google OAuth provider.

### System Architecture

Architecture of the NextAuth authentication system with files.

```
NextAuth
   ├── next-auth.d.ts
   ├── NextAuthOptions ──────┬─► providers [ ] (CredentialProvider: Google OAuth)
   ├── [...nextauth]         ├─► callbacks (jwt, session)
   ├── register              |─► pages
   └── proxy                 |─► Session (Strategy, MaxAge)
                             └─► Secret
```

#### Signing in Workflow:

1. "Continue with Google" calls signIn("google"), which gets a CSRF (Cross-Site Request Forgery) token and POSTs to `/api/auth/signin/google`.
2. NextAuth creates a state value and a PKCE (Proof Key for Code Exchange) verifier, stores them in short-lived httpOnly cookies, and redirects to Google.
3. Google redirects back with a one-time code. The server checks state, exchanges the code, verifier and client secret for tokens, and validates the ID token.
4. It looks up the Account row by provider and Google ID. A new user gets a User row with the role user, plus a linked account. If the email already exists unlinked, sign-in is refused instead of silently merged.
5. The JWT callback loads role, name and image from PostgreSQL. The token is encrypted, not just signed, and stored in an httpOnly, SameSite=Lax cookie, Secure over HTTPS. It lasts 30 days and renews through /api/auth/session.
6. The client then moves anonymous progress into the account and syncs it.

##### CSRF (Cross-Site Request Forgery) token

Your authentication cookies are given to every web app by default (But we can change that using SameSite="strict"). But that is not enough. That doesn't prevent any other server from sending a request to your server.

That's where the CSRF token comes in. This is internally handled by NextAuth.

The server checks the CSRF token every time a request is sent to the server.

> The CSRF token protects from Cross-Site Request Forgery attacks.

##### PKCE (Proof Key for Code Exchange) verifier

PKCE verification is only needed in the OAuth Authentication workflow. It sends a random hashed code and a hashing algorithm to the Google Authenticator. Then Google Authenticator will return the verification code to the server. And the server will return the verification code with the original random code.

Then Google will hash the random code with the given hashing algorithm, and if it matches the first given random hashed code, then Google will trust the website.

###### PKCE Architecture Diagram

```
User -> Sign In with Google -> auth.google.com?client_id&hashed_random_code&hashingAlgorithm -> backend.ze.org?code=437 -> auth.google.com?code=437&random_code
```

Then Google will hash the random code with the given hashing algorithm, and if it matches the first given random hashed code, then Google will trust the website.

```
auth.google.com -> backend.ze.org?accessToken=ACCESS_TOKEN
```

###### Why PKCE?

PKCE is used by public clients (Eg, Native or Single-Page Applications). This is used in this app to add extra in-depth security against authorisation code injection attacks. This is recommended by OAuth 2.0 Security Best Current Practice (RFC 9700).

`clientSecret` proves which app is exchanging the code, not which `user/session` started the login. With PKCE, the random `code_verifier` stays in an `httpOnly cookie` in the browser that began the sign-in. If an attacker tricks your callback into receiving their own valid code, your server's `clientSecret` would otherwise exchange it—logging the victim into the attacker's account.

PKCE makes Google reject the exchange because the cookie's verifier won't match the attacker's challenge.

PKCE is used in this app because the authentication tokens are stored in the browser.

> PKCE is just a security extension, not an authentication replacement. It's used to prevent CSRF and authorisation code injection attacks.

#### Accessing a protected route, say `/admin`:

1. proxy.ts decrypts the cookie with getToken, without a database call. No token means `/join`; a non-admin goes to `/profile`.
2. The admin layout calls getServerSession, which re-runs the jwt callback, so the role is read fresh from the database.
3. Protected API handlers check again and return 401 or 403. This is the real security boundary. Private data is scoped to the session's user ID, as in getNoteById(user.id, id).

### Data Model

There are 4 models involved in the authentication process.

1. `User`: used by NextAuth and app code.
2. `Account`: used by NextAuth's PrismaAdapter internally to link Google OAuth accounts to `User` rows.
3. `Session`: Present only for PrismaAdapter compatibility (unused at runtime) because session: { strategy: "jwt" } keeps sessions in cookies.
4. `VerificationToken`: Present only for PrismaAdapter compatibility (unused at runtime) because there is no email magic-link provider.

### Work Required

There is some work required.

- Remove on-route access verification from `/api/v1/contribute` routes. And check permissions in the `proxy.ts` middleware.
- Verify the role of the user in the `JWT token` using the `database`.
- Find out the root cause of OAuthCallback sign-in errors and fix them.
