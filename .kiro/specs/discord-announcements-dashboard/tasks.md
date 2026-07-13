# Implementation Plan: Discord Announcements Dashboard

## Overview

Build a Next.js 16 App Router application that enables authenticated users to generate AI-powered Discord announcements, preview content, publish to a channel, and view announcement history. The implementation wraps the pre-generated NSwag API client with Server Actions, uses JWT session cookies for auth, Zod for validation, and React 19's `useActionState` for form handling.

## Tasks

- [x] 1. Set up project foundation and shared utilities
  - [x] 1.1 Create session management utilities
    - Create `lib/session.ts` with `createSession(token)`, `getSession()`, and `deleteSession()` functions
    - Use `jose` library for JWT sign/verify with HTTP-only cookies
    - Define `SessionPayload` interface with `sub`, `iat`, `exp` fields
    - Configure 24-hour session expiry
    - _Requirements: 2.1, 3.1, 3.2, 8.1_

  - [x] 1.2 Create API integration layer
    - Create `lib/api/client.ts` with factory functions `getAnnouncementClient`, `getLoginClient`, `getAccountClient`
    - Configure axios instances with 30-second timeout and bearer token injection from session cookie
    - Add 401/403 response interceptor that clears session and redirects to `/login?expired=true`
    - _Requirements: 8.2, 6.6_

  - [x] 1.3 Create Zod validation schemas
    - Create `lib/validations/auth.ts` with `loginSchema` and `registerSchema`
    - Create `lib/validations/announcement.ts` with `announcementSchema`
    - Implement all field constraints per design (length limits, ranges, date validation)
    - _Requirements: 1.2, 1.3, 2.2, 4.1, 4.5, 4.6_

  - [x] 1.4 Create shared types and constants
    - Create `lib/types/announcement.ts` with `EVENT_TYPE_LABELS`, `TONE_LABELS`, `STATUS_LABELS` mappings
    - Define `AuthFormState` and `AnnouncementFormState` types
    - _Requirements: 7.2_

- [x] 2. Implement authentication system
  - [x] 2.1 Create auth Server Actions
    - Create `lib/actions/auth.ts` with `loginAction`, `registerAction`, `logoutAction`
    - `loginAction`: validate with Zod → call `LoginClient.login` → check result is `_1` → create session → redirect to dashboard
    - `registerAction`: validate with Zod → call `AccountClient.register` → redirect to login on success
    - `logoutAction`: call `LoginClient.logout` → always clear session → redirect to `/login`
    - Handle domain errors (display server message), network errors (preserve form state), and auth errors
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.5, 3.1, 3.2, 3.3_

  - [x] 2.2 Create route protection with proxy.ts
    - Create `proxy.ts` at project root
    - Check JWT cookie on every request; redirect unauthenticated users to `/login`
    - Allow unauthenticated access to `/login` and `/register` only
    - Redirect authenticated users away from `/login` and `/register` to `/dashboard`
    - Preserve originally requested URL for post-login redirect
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 2.4_

  - [x] 2.3 Create AuthContext provider
    - Create `lib/context/auth-context.tsx` with `AuthProvider` and `useAuth` hook
    - Provide `{ user, isAuthenticated }` from decoded session info
    - _Requirements: 2.4, 3.4_

  - [ ]* 2.4 Write property tests for auth validation schemas
    - **Property 1: Registration schema accepts all valid inputs**
    - **Property 2: Registration schema rejects invalid inputs**
    - **Property 3: Login schema rejects empty credentials**
    - **Validates: Requirements 1.2, 1.3, 2.2**

- [x] 3. Implement auth UI pages
  - [x] 3.1 Create auth layout and login page
    - Create `app/(auth)/layout.tsx` with centered card layout
    - Create `app/(auth)/login/page.tsx` with login form using `useActionState` bound to `loginAction`
    - Display field-level validation errors inline
    - Display server error messages (login failure description)
    - Show session-expired message when `?expired=true` query param is present
    - _Requirements: 2.1, 2.2, 2.3, 2.5, 8.2, 8.4_

  - [x] 3.2 Create registration page
    - Create `app/(auth)/register/page.tsx` with register form using `useActionState` bound to `registerAction`
    - Include fields: userName, emailAddress, password, appName
    - Display inline validation errors and server domain errors
    - Preserve form input on failure
    - _Requirements: 1.2, 1.3, 1.4, 1.5_

- [x] 4. Checkpoint - Auth system verification
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Implement announcement generation
  - [x] 5.1 Create announcement Server Actions
    - Create `lib/actions/announcements.ts` with `generateAction`, `publishAction`, `fetchAnnouncementsAction`, `fetchAnnouncementAction`
    - `generateAction`: validate with Zod → call `AnnouncementClient.generate` → return `AnnouncementDto`
    - `publishAction`: call `AnnouncementClient.publish` with id and `PublishAnnouncementDto` → handle timeout with AbortController (30s)
    - `fetchAnnouncementsAction`: call `AnnouncementClient.announcementAll` → return sorted list
    - `fetchAnnouncementAction`: call `AnnouncementClient.announcement` → return single dto
    - Handle all error categories (validation, domain, auth, network, server)
    - _Requirements: 4.2, 4.3, 4.4, 5.1, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 7.1, 7.6_

  - [x] 5.2 Create announcement form page
    - Create `app/(dashboard)/announcements/new/page.tsx` with `AnnouncementForm` component
    - Include fields: title (text, max 100), eventType (select 0-9), tone (select 0-3), eventDate (date picker), roughNotes (textarea, max 2000)
    - Use `useActionState` bound to `generateAction`
    - Show loading indicator and disable submit while pending
    - Display inline validation errors per field
    - On success, redirect to announcement detail/preview page with generated data
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

  - [ ]* 5.3 Write property tests for announcement validation schema
    - **Property 4: Announcement schema accepts all valid inputs**
    - **Property 5: Announcement schema rejects invalid inputs**
    - **Validates: Requirements 4.2, 4.5, 4.6**

- [x] 6. Implement announcement preview and publishing
  - [x] 6.1 Create announcement detail/preview page
    - Create `app/(dashboard)/announcements/[id]/page.tsx`
    - Display discordContent, clanMailContent, clanChatContent, title, and eventDate from the AnnouncementDto
    - Show "Regenerate" and "Publish" action buttons when status is not Published
    - "Regenerate" navigates back to form pre-filled with original values (title, eventType, tone, eventDate, roughNotes)
    - Handle empty/undefined discordContent: show message and enable only "Regenerate"
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

  - [x] 6.2 Implement publish functionality
    - Add `PublishButton` component that calls `publishAction` with announcement id and channelId
    - Show loading indicator during publish, disable all publish actions to prevent duplicates
    - On success: display confirmation message (max 5s) then navigate to dashboard history
    - On non-auth error: display server error message, preserve preview, keep publish enabled
    - On 401/403: redirect to login with permission message
    - On timeout (30s): display timeout error, keep publish enabled for retry
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_

- [x] 7. Implement announcement history dashboard
  - [x] 7.1 Create dashboard layout and page
    - Create `app/(dashboard)/layout.tsx` with navigation shell (nav bar, logout button)
    - Create `app/(dashboard)/dashboard/page.tsx` that fetches all announcements via `fetchAnnouncementsAction`
    - Display loading indicator while fetching
    - Display error message with retry button on failure
    - Display empty state message when no announcements exist
    - _Requirements: 7.1, 7.3, 7.4, 7.5_

  - [x] 7.2 Create announcement list component
    - Create `AnnouncementList` and `AnnouncementCard` components
    - Display each item with: title, eventType label, eventDate, status label, publishedAt (only when Published)
    - Sort by eventDate descending (most recent first)
    - Each card links to the announcement detail page
    - _Requirements: 7.1, 7.2, 7.6_

  - [ ]* 7.3 Write property tests for announcement list sorting and display
    - **Property 6: Announcement list sort order**
    - **Property 7: Announcement display conditional publishedAt**
    - **Validates: Requirements 7.1, 7.2**

- [x] 8. Wire root layout and navigation
  - [x] 8.1 Configure root layout and entry point
    - Update `app/layout.tsx` to include `AuthProvider`, global styles, and font configuration
    - Update `app/page.tsx` to redirect to `/dashboard`
    - Wire logout button in dashboard layout to `logoutAction`
    - _Requirements: 2.4, 3.1, 3.4, 8.5_

  - [ ]* 8.2 Write unit tests for Server Actions
    - Test auth actions: login success/failure, register success/domain-error, logout cleanup
    - Test announcement actions: generate happy path, publish success/timeout/error, fetch list/detail
    - Mock API clients and session utilities
    - _Requirements: 1.2, 1.4, 2.1, 2.3, 4.2, 6.1, 6.4_

- [x] 9. Final checkpoint - Full integration verification
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- The project uses Next.js 16 App Router — consult `node_modules/next/dist/docs/` for API changes
- The generated API client at `services/generated/AnnouncementsAPI.ts` should not be modified
- Install `jose`, `zod`, and `fast-check` (dev) as new dependencies

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.3", "1.4"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1", "2.2", "2.3"] },
    { "id": 3, "tasks": ["2.4", "3.1", "3.2"] },
    { "id": 4, "tasks": ["5.1"] },
    { "id": 5, "tasks": ["5.2", "5.3"] },
    { "id": 6, "tasks": ["6.1", "6.2"] },
    { "id": 7, "tasks": ["7.1", "7.2"] },
    { "id": 8, "tasks": ["7.3", "8.1"] },
    { "id": 9, "tasks": ["8.2"] }
  ]
}
```
