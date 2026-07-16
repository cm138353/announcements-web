# Implementation Plan: Discord Announcements Update

## Overview

This plan converts the existing read-only announcements app into a full-featured editor with save/delete/publish/regenerate actions, adds an announcement history list, introduces a Discord settings page for OAuth + channel configuration, enforces character limits on content fields, and updates navigation. All work follows the established patterns: server actions for API calls, `"use client"` components for interactive state, Zod validation, and Tailwind CSS.

## Tasks

- [x] 1. Set up core infrastructure and shared utilities
  - [x] 1.1 Add DiscordClient factory to lib/api/client.ts and add CHAR_LIMITS constant
    - Add `getDiscordClient(token)` to `lib/api/client.ts` following the existing `getAnnouncementClient` pattern
    - Add `CHAR_LIMITS` constant object (`{ clanMailContent: 256, clanChatContent: 128 }`) to `lib/types/announcement.ts`
    - Import `DiscordClient` from `@/services/generated/AnnouncementsAPI`
    - _Requirements: 9.1, 9.3, 9.7, 4.1, 4.2_

  - [x] 1.2 Create update announcement validation schema
    - Add `updateAnnouncementSchema` to `lib/validations/announcement.ts`
    - Schema validates: title (1-100 chars, required), eventType (1-10), tone (1-4), eventDate (date), roughNotes (max 2000, optional), discordContent (optional), clanMailContent (max 256, optional), clanChatContent (max 128, optional)
    - Export the inferred type `UpdateAnnouncementFormValues`
    - _Requirements: 2.7, 4.4, 4.5_

  - [x] 1.3 Create CharacterCounter component
    - Create `components/character-counter.tsx` as a `"use client"` component
    - Props: `count: number`, `max: number`
    - Display format: "{count}/{max}"
    - Apply error state styling (red text) when count exceeds max
    - _Requirements: 4.1, 4.2, 4.6, 4.7_

  - [ ]* 1.4 Write property test for CharacterCounter accuracy and error state
    - **Property 2: Character counter accuracy and error state**
    - **Validates: Requirements 4.1, 4.2, 4.6, 4.7**
    - Use fast-check to generate arbitrary strings, verify displayed count matches string length
    - Verify error state active if and only if length exceeds max

  - [ ]* 1.5 Write property test for validation schema correctness
    - **Property 1: Create form validation round-trip**
    - **Validates: Requirements 1.4**
    - Use fast-check to generate valid/invalid input tuples
    - Verify schema accepts all valid inputs and rejects all invalid inputs

- [x] 2. Implement announcement server actions (update, delete, publish rewrite)
  - [x] 2.1 Add updateAnnouncementAction server action
    - Add to `lib/actions/announcements.ts`
    - Validate input with `updateAnnouncementSchema`
    - Call `announcementPUT(id, updateDto)` via `AnnouncementClient`
    - Return `{ success: true }` or `{ success: false, message: string }`
    - Handle auth errors (401/403 → redirect), network errors, and API exceptions
    - _Requirements: 2.7, 2.8, 2.9, 2.10_

  - [x] 2.2 Add deleteAnnouncementAction server action
    - Add to `lib/actions/announcements.ts`
    - Call `announcementDELETE(id)` via `AnnouncementClient`
    - Return `{ success: true }` or `{ success: false, message: string }`
    - Handle auth errors and API exceptions
    - _Requirements: 3.3, 3.4, 3.5_

  - [x] 2.3 Rewrite publishAnnouncementAction server action
    - Update existing `publishAction` in `lib/actions/announcements.ts`
    - Change to call `client.publish(id)` with only the announcement id (no DTO needed per design)
    - Remove the channelId parameter
    - Keep AbortController timeout and error handling
    - _Requirements: 5.2, 5.3, 5.4, 5.5, 5.6_

  - [x] 2.4 Update fetchAnnouncementsAction to sort by creationTime descending
    - Change sort in `fetchAnnouncementsAction` from `eventDate` to `creationTime` descending
    - Return error information instead of silently returning empty array on non-auth failures
    - _Requirements: 7.1, 7.3_

- [x] 3. Implement Discord server actions
  - [x] 3.1 Create lib/actions/discord.ts with all Discord actions
    - Create `getDiscordConnectUrlAction` — calls `DiscordClient.connectUrl()`, returns `{ url, state }` or error
    - Create `getDiscordServersAction` — calls `DiscordClient.servers()`, returns guild array or error
    - Create `getDiscordChannelsAction(guildId)` — calls `DiscordClient.channels(guildId)`, returns channel array or error
    - Create `saveDiscordConfigAction(guildId, channelId)` — calls `DiscordClient.saveConfiguration(dto)`, returns success/error
    - All actions: use `getDiscordClient(session.accessToken)`, handle auth errors with redirect
    - _Requirements: 8.2, 8.6, 9.1, 9.3, 9.7_

- [x] 4. Checkpoint - Verify server actions compile
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Implement Detail Editor page (rewrite from read-only to editable)
  - [x] 5.1 Create AnnouncementEditor client component
    - Create `components/announcement-editor.tsx` as a `"use client"` component
    - Props: initial `AnnouncementDto` data (plain object from server component)
    - Render editable fields: title (text input), eventType (dropdown), eventDate (date picker), tone (dropdown), roughNotes (textarea), discordContent (textarea), clanMailContent (textarea with CharacterCounter), clanChatContent (textarea with CharacterCounter)
    - Render read-only fields: status, creationTime, publishedAt
    - Use `EVENT_TYPE_LABELS`, `TONE_LABELS`, `STATUS_LABELS` for dropdowns and display
    - Integrate CharacterCounter for clanMailContent (max 256) and clanChatContent (max 128)
    - Disable Save button when character limits are exceeded
    - Call `updateAnnouncementAction` on Save, show success/error messages
    - Show loading state and disable Save button during API call
    - _Requirements: 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 11.1, 11.2, 11.3, 11.4_

  - [ ]* 5.2 Write property test for save button enablement
    - **Property 3: Save button enablement tied to character limits**
    - **Validates: Requirements 4.4, 4.5, 4.8**
    - Use fast-check to generate string pairs (clanMailContent, clanChatContent) of various lengths
    - Verify Save button disabled iff clanMailContent > 256 OR clanChatContent > 128

  - [x] 5.3 Create DeleteButton client component
    - Create `components/delete-button.tsx` as a `"use client"` component
    - Props: `announcementId: string`
    - Render Delete button, show confirmation dialog on click
    - On confirm: call `deleteAnnouncementAction`, navigate to `/announcements` on success
    - On cancel: close dialog
    - Show error message if delete fails, keep dialog open
    - Show loading state and disable button during API call
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

  - [x] 5.4 Refactor PublishButton component
    - Update `components/publish-button.tsx`
    - Remove channelId prop/dependency (publish no longer needs channel selection)
    - Call updated `publishAnnouncementAction(id)` — only announcement id needed
    - On success: display success message, update local status to Published
    - On error: check if Discord config error → show message with link to `/settings/discord`; otherwise show generic error
    - Show loading state and disable button during API call
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

  - [ ]* 5.5 Write property test for publish button visibility
    - **Property 4: Publish button visibility**
    - **Validates: Requirements 5.1, 5.7**
    - Use fast-check to generate discordContent strings and status values
    - Verify Publish button visible iff discordContent has non-whitespace AND status ≠ Published (3)

  - [x] 5.6 Create RegenerateLink component
    - Create `components/regenerate-link.tsx` as a `"use client"` component (or server component if no interactivity needed)
    - Props: announcement data fields (title, eventType, tone, eventDate, roughNotes)
    - Build URL to `/announcements/new` with query params matching field values
    - Render as a styled link
    - _Requirements: 6.1, 6.2, 6.3_

  - [ ]* 5.7 Write property test for regenerate URL construction
    - **Property 5: Regenerate URL construction**
    - **Validates: Requirements 6.2**
    - Use fast-check to generate AnnouncementDto objects
    - Verify URL points to `/announcements/new` with query params matching announcement field values

  - [x] 5.8 Rewrite the [id]/page.tsx detail page
    - Convert to server component that fetches data and renders `AnnouncementEditor`
    - Fetch announcement via `fetchAnnouncementAction(id)`
    - Handle 404 → show "not found" message with link to `/announcements`
    - Handle other errors → show error banner
    - Pass data to `AnnouncementEditor` client component
    - Show `DeleteButton` when status is not Published
    - Show `PublishButton` when discordContent has non-whitespace AND status ≠ Published
    - Show `RegenerateLink` when status is not Published
    - Add back link to `/announcements`
    - _Requirements: 2.1, 2.2, 2.3, 2.11, 2.12, 12.3_

- [x] 6. Checkpoint - Verify detail editor compiles and renders
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Implement History Page
  - [x] 7.1 Create announcements history page at app/(dashboard)/announcements/page.tsx
    - Server component that calls `fetchAnnouncementsAction()`
    - Display each announcement: title, eventType (via EVENT_TYPE_LABELS), eventDate (locale formatted), status (via STATUS_LABELS), publishedAt (locale formatted or dash)
    - Each row links to `/announcements/{id}`
    - Show "Create Announcement" button linking to `/announcements/new`
    - Show loading state during fetch
    - Show error message with retry button on failure
    - Show empty state with link to `/announcements/new` when no announcements exist
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8_

  - [ ]* 7.2 Write property test for history list sort order
    - **Property 6: History list sort order**
    - **Validates: Requirements 7.3**
    - Use fast-check to generate announcement arrays with distinct creationTime values
    - Verify rendered order is descending by creationTime

- [x] 8. Implement Discord Settings Page
  - [x] 8.1 Create DiscordConnect client component
    - Create `components/discord-connect.tsx` as a `"use client"` component
    - Render "Connect Discord" button
    - On click: call `getDiscordConnectUrlAction`, redirect to returned URL via `window.location.href`
    - Show loading state and disable button during API call
    - Show error message on failure
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.7_

  - [x] 8.2 Create DiscordServerChannelConfig client component
    - Create `components/discord-server-channel-config.tsx` as a `"use client"` component
    - On mount (or when triggered): call `getDiscordServersAction` to populate server dropdown
    - Show "No eligible Discord servers found" and hide dropdown if empty array returned
    - On server selection: call `getDiscordChannelsAction(guildId)` to populate channel dropdown
    - Display each channel prefixed with "#"
    - Show message if no channels available for selected server
    - Disable Save button until both server and channel selected
    - On Save: call `saveDiscordConfigAction(guildId, channelId)`, show success/error
    - Disable all controls during any API call
    - Handle server/channel load errors with messages
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 9.9, 9.10, 9.11_

  - [ ]* 8.3 Write property test for server dropdown completeness
    - **Property 7: Server dropdown completeness**
    - **Validates: Requirements 9.1**
    - Use fast-check to generate non-empty arrays of DiscordGuildDto objects
    - Verify dropdown contains exactly one option per guild displaying guild name

  - [ ]* 8.4 Write property test for channel dropdown format
    - **Property 8: Channel dropdown format**
    - **Validates: Requirements 9.4**
    - Use fast-check to generate non-empty arrays of DiscordChannelDto objects
    - Verify dropdown contains one option per channel with name prefixed by "#"

  - [x] 8.5 Create Discord Settings page at app/(dashboard)/settings/discord/page.tsx
    - Check for `connected=true` query parameter
    - If not connected: show `DiscordConnect` component
    - If connected: show success message and `DiscordServerChannelConfig` component (auto-load servers)
    - _Requirements: 8.1, 8.5, 8.6, 8.8_

- [x] 9. Update navigation and dashboard redirect
  - [x] 9.1 Update dashboard layout navigation
    - Update `app/(dashboard)/layout.tsx` to include nav links: /announcements (History), /announcements/new (Create), /settings/discord (Discord Settings)
    - Add active state styling based on current route (use `usePathname` or server-side detection)
    - _Requirements: 12.1, 12.4_

  - [x] 9.2 Redirect /dashboard to /announcements
    - Rewrite `app/(dashboard)/dashboard/page.tsx` to perform a server-side redirect to `/announcements`
    - _Requirements: 12.2_

- [x] 10. Update Create Form for query param pre-fill
  - [x] 10.1 Update announcements/new/page.tsx to read and apply query parameters
    - Read query params (title, eventType, tone, eventDate, roughNotes) from searchParams
    - Pre-fill form fields with those values when present
    - Update navigation on success to use `/announcements/{id}` instead of `/dashboard`
    - _Requirements: 1.9, 6.2_

- [x] 11. Final checkpoint - Full integration verification
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional property-based test tasks and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties using fast-check
- Read Next.js docs from `node_modules/next/dist/docs/` before writing any code (per AGENTS.md)
- The project currently has no test framework installed — fast-check, vitest (or jest), and @testing-library/react will need to be added as devDependencies when implementing test tasks
- All server actions follow the established pattern in `lib/actions/announcements.ts`
- The DiscordClient is already generated in `services/generated/AnnouncementsAPI.ts` — only the factory function is needed

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3"] },
    { "id": 1, "tasks": ["1.4", "1.5", "2.1", "2.2", "2.3", "2.4", "3.1"] },
    { "id": 2, "tasks": ["5.1", "5.3", "5.4", "5.6", "7.1", "8.1", "8.2"] },
    { "id": 3, "tasks": ["5.2", "5.5", "5.7", "5.8", "7.2", "8.3", "8.4", "8.5"] },
    { "id": 4, "tasks": ["9.1", "9.2", "10.1"] }
  ]
}
```
