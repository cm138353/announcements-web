# Design Document: Discord Announcements Update

## Overview

This design extends the existing Next.js App Router announcements application with an editable detail page, announcement history list, Discord settings page, character-limited content fields, and refined publish/delete/regenerate actions. The system relies on NSwag-generated API clients (`AnnouncementClient`, `DiscordClient`) communicating with a .NET backend, using cookie-based JWT sessions for authentication.

The key architectural additions are:
1. Converting the read-only detail page into an interactive editor with save/delete/publish/regenerate actions
2. Adding a dedicated `/announcements` history list route
3. Adding a `/settings/discord` page for OAuth connection and server/channel configuration
4. Introducing character counting with limit enforcement on content fields
5. Updating navigation to include all new routes

All new pages follow the existing patterns: server actions for API calls, `"use client"` components for interactive state, Zod validation, and Tailwind CSS for styling.

## Architecture

```mermaid
graph TD
    subgraph "Next.js App Router"
        A["/announcements/new<br/>Create Form"] -->|generate API| B[API Client Layer]
        C["/announcements/[id]<br/>Detail Editor"] -->|GET/PUT/DELETE/publish| B
        D["/announcements<br/>History Page"] -->|list all| B
        E["/settings/discord<br/>Discord Settings"] -->|connectUrl/servers/channels/save| B
    end

    subgraph "Client Layer"
        B --> F[AnnouncementClient]
        B --> G[DiscordClient]
    end

    subgraph "Auth"
        H[Session Cookie JWT] --> B
        B -->|401/403| I[Redirect to /login]
    end

    F --> J[.NET Backend API]
    G --> J
```

### Key Design Decisions

1. **Client-side form state for the Detail Editor**: The detail page loads data via a server component fetch, then hands off to a `"use client"` editor component. This allows real-time character counting, optimistic UI updates, and proper loading state management without full page reloads on each save.

2. **Server Actions for all mutations**: All API calls (save, delete, publish) go through server actions in `lib/actions/`. This keeps the access token on the server side and leverages Next.js built-in form handling patterns already established in the codebase.

3. **DiscordClient factory function**: A new `getDiscordClient(token)` function in `lib/api/client.ts` mirrors the existing `getAnnouncementClient(token)` pattern, reusing the authenticated Axios instance with the 401/403 interceptor.

4. **Validation layer separation**: Character limits (256 for clan mail, 128 for clan chat) are enforced client-side for UX and also validated in the update server action. The Zod schema for updates extends the creation schema with content field validations.

5. **Redirect /dashboard to /announcements**: A server-side redirect replaces the current dashboard page, making `/announcements` the primary landing page after login.

## Components and Interfaces

### New Route Structure

```
app/(dashboard)/
├── announcements/
│   ├── page.tsx                    # History list (NEW)
│   ├── new/page.tsx                # Create form (EXISTS - minor update for query params)
│   └── [id]/page.tsx               # Detail editor (REWRITE from read-only to editable)
├── settings/
│   └── discord/page.tsx            # Discord settings (NEW)
├── dashboard/page.tsx              # Redirect to /announcements (REWRITE)
└── layout.tsx                      # Updated nav links
```

### Components

| Component | Location | Type | Purpose |
|-----------|----------|------|---------|
| `AnnouncementEditor` | `components/announcement-editor.tsx` | Client | Editable form with save/character counting |
| `DeleteButton` | `components/delete-button.tsx` | Client | Delete with confirmation dialog |
| `PublishButton` | `components/publish-button.tsx` | Client | Publish action (refactored) |
| `RegenerateLink` | `components/regenerate-link.tsx` | Client | Link to /announcements/new with params |
| `CharacterCounter` | `components/character-counter.tsx` | Client | Displays "{count}/{max}" with error state |
| `DiscordConnect` | `components/discord-connect.tsx` | Client | OAuth connect button + redirect |
| `DiscordServerChannelConfig` | `components/discord-server-channel-config.tsx` | Client | Server/channel dropdowns + save |
| `AnnouncementList` | `components/announcement-list.tsx` | Server | List rendering (EXISTS - update) |
| `NavigationBar` | In layout.tsx | Server | Updated nav with active state |

### Server Actions

| Action | File | Purpose |
|--------|------|---------|
| `generateAction` | `lib/actions/announcements.ts` | Existing - no change |
| `fetchAnnouncementsAction` | `lib/actions/announcements.ts` | Existing - update sort to use creationTime |
| `fetchAnnouncementAction` | `lib/actions/announcements.ts` | Existing - no change |
| `updateAnnouncementAction` | `lib/actions/announcements.ts` | NEW - calls `announcementPUT` |
| `deleteAnnouncementAction` | `lib/actions/announcements.ts` | NEW - calls `announcementDELETE` |
| `publishAnnouncementAction` | `lib/actions/announcements.ts` | REWRITE - calls `publish(id)` (no DTO needed) |
| `getDiscordConnectUrlAction` | `lib/actions/discord.ts` | NEW - calls `DiscordClient.connectUrl` |
| `getDiscordServersAction` | `lib/actions/discord.ts` | NEW - calls `DiscordClient.servers` |
| `getDiscordChannelsAction` | `lib/actions/discord.ts` | NEW - calls `DiscordClient.channels(guildId)` |
| `saveDiscordConfigAction` | `lib/actions/discord.ts` | NEW - calls `DiscordClient.saveConfiguration` |

### API Client Updates

```typescript
// lib/api/client.ts - new export
export function getDiscordClient(token?: string): DiscordClient {
  return new DiscordClient(API_BASE_URL, createAuthenticatedInstance(token));
}
```

## Data Models

### Existing DTOs (from NSwag-generated code)

```typescript
// AnnouncementDto fields:
interface IAnnouncementDto {
  id?: string;
  userId?: string;
  title?: string;
  eventType?: ClashEventType;       // enum 1-10
  eventDate?: Date;
  tone?: AnnouncementTone;          // enum 1-4
  status?: AnnouncementStatus;      // enum 1-3 (Draft, Generated, Published)
  roughNotes?: string;
  discordContent?: string;
  clanMailContent?: string;
  clanChatContent?: string;
  publishedAt?: Date;
  creationTime?: Date;
}

// UpdateAnnouncementDto fields:
interface IUpdateAnnouncementDto {
  title?: string;
  eventType?: ClashEventType;
  eventDate?: Date;
  tone?: AnnouncementTone;
  roughNotes?: string;
  discordContent?: string;
  clanMailContent?: string;
  clanChatContent?: string;
}

// Discord DTOs:
interface IDiscordConnectUrlDto { url?: string; state?: string; }
interface IDiscordGuildDto { id?: string; name?: string; owner?: boolean; permissions?: string; icon?: string; }
interface IDiscordChannelDto { id?: string; name?: string; type?: number; position?: number; parent_id?: string; }
interface ISaveDiscordConfigurationDto { guildId?: string; channelId?: string; }
```

### New Validation Schemas

```typescript
// lib/validations/announcement.ts - new schema for updates
export const updateAnnouncementSchema = z.object({
  title: z.string().min(1, "Title is required").max(100, "Title cannot exceed 100 characters"),
  eventType: z.coerce.number().int().min(1).max(10),
  tone: z.coerce.number().int().min(1).max(4),
  eventDate: z.coerce.date(),
  roughNotes: z.string().max(2000, "Notes cannot exceed 2000 characters").optional().or(z.literal("")),
  discordContent: z.string().optional().or(z.literal("")),
  clanMailContent: z.string().max(256, "Clan mail cannot exceed 256 characters").optional().or(z.literal("")),
  clanChatContent: z.string().max(128, "Clan chat cannot exceed 128 characters").optional().or(z.literal("")),
});
```

### Constants

```typescript
// lib/types/announcement.ts - new constants
export const CHAR_LIMITS = {
  clanMailContent: 256,
  clanChatContent: 128,
} as const;
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Create form validation round-trip

*For any* set of input values where title is 1-100 non-empty characters, eventType is 1-10, tone is 1-4, eventDate is today or later, and roughNotes is 0-2000 characters, the `announcementSchema` SHALL accept the input. *For any* input violating any of these constraints, the schema SHALL reject it.

**Validates: Requirements 1.4**

### Property 2: Character counter accuracy and error state

*For any* string value in clanMailContent or clanChatContent, the CharacterCounter component SHALL display the string's length as the count and the field's maximum (256 or 128 respectively) as the max. The counter SHALL be in an error state if and only if the string's length exceeds its field's maximum.

**Validates: Requirements 4.1, 4.2, 4.6, 4.7**

### Property 3: Save button enablement tied to character limits

*For any* pair of strings (clanMailContent, clanChatContent), the Save button SHALL be disabled if and only if clanMailContent length exceeds 256 OR clanChatContent length exceeds 128.

**Validates: Requirements 4.4, 4.5, 4.8**

### Property 4: Publish button visibility

*For any* announcement where discordContent contains at least one non-whitespace character AND status is not Published (not equal to 3), the Publish button SHALL be visible. In all other cases, it SHALL be hidden.

**Validates: Requirements 5.1, 5.7**

### Property 5: Regenerate URL construction

*For any* AnnouncementDto, the regenerate link SHALL produce a URL pointing to `/announcements/new` with query parameters `title`, `eventType`, `tone`, `eventDate`, and `roughNotes` matching the announcement's corresponding field values.

**Validates: Requirements 6.2**

### Property 6: History list sort order

*For any* list of AnnouncementDto objects with distinct creationTime values, the History_Page SHALL render them in descending creationTime order (newest first).

**Validates: Requirements 7.3**

### Property 7: Server dropdown completeness

*For any* non-empty array of DiscordGuildDto objects returned by the servers API, the server dropdown SHALL contain exactly one option per guild, each displaying the guild's name.

**Validates: Requirements 9.1**

### Property 8: Channel dropdown format

*For any* non-empty array of DiscordChannelDto objects returned by the channels API, the channel dropdown SHALL contain exactly one option per channel, each displaying the channel's name prefixed with "#".

**Validates: Requirements 9.4**

## Error Handling

### Error Extraction Strategy

All API errors are surfaced using a consistent pattern. The NSwag-generated clients throw `ApiException` or return `RemoteServiceErrorResponse` objects. The error extraction logic:

```typescript
function extractErrorMessage(error: unknown): string {
  if (error instanceof RemoteServiceErrorResponse) {
    return error.error?.message || "An unexpected error occurred";
  }
  if (ApiException.isApiException(error)) {
    return error.message || "An unexpected error occurred";
  }
  if (isNetworkError(error)) {
    return "Could not connect to server. Please check your connection.";
  }
  return "Something went wrong. Please try again.";
}
```

### Error Handling by Component

| Component | Error Source | Behavior |
|-----------|-------------|----------|
| Detail Editor - Load | 404 from GET | Show "not found" with link to /announcements |
| Detail Editor - Load | Non-404 error | Show error message banner |
| Detail Editor - Save | PUT failure | Show error message, keep form state |
| Detail Editor - Delete | DELETE failure | Show error in dialog, keep dialog open |
| Detail Editor - Publish | Discord config error | Show error with link to /settings/discord |
| Detail Editor - Publish | Other error | Show generic error message |
| History Page | List failure | Show error + retry button |
| Discord Settings | connectUrl failure | Show error, re-enable button |
| Discord Settings | servers failure | Show error + retry option |
| Discord Settings | channels failure | Show error, retain server selection |
| Discord Settings | saveConfiguration failure | Show error, retain selections |

### Discord Configuration Error Detection

When the publish API fails, the error message is checked for Discord-related keywords to determine if the user needs to configure their Discord settings:

```typescript
function isDiscordConfigError(message: string): boolean {
  const keywords = ["discord", "channel", "server", "guild", "not configured", "configuration"];
  return keywords.some(kw => message.toLowerCase().includes(kw));
}
```

### Auth Error Handling

All server actions check for 401/403 responses. The Axios interceptor on the authenticated instance handles this automatically by clearing the session and triggering a redirect to `/login?expired=true`. Server actions also explicitly check `isAuthError` as a safety net.

## Testing Strategy

### Unit Tests (Example-Based)

Unit tests cover specific UI behaviors, rendering correctness, and integration points:

- **Create Form**: Field rendering, dropdown options, loading states, error display, query param pre-fill
- **Detail Editor**: Loading state, field editability, read-only fields, button visibility by status, success/error messages
- **Delete Flow**: Confirmation dialog open/close/confirm, navigation on success
- **History Page**: Empty state, loading state, error + retry, link correctness
- **Discord Settings**: Connect button, OAuth redirect, server/channel dropdown rendering, empty states, save enablement

### Property-Based Tests

Property tests use the **fast-check** library (already available in the npm ecosystem for TypeScript/JavaScript projects) to verify universal properties across generated inputs.

**Configuration:**
- Minimum 100 iterations per property test
- Each test tagged with feature and property reference

**Properties to implement:**

1. **Validation schema correctness** (Property 1) — Generate random valid/invalid form input tuples, verify schema accept/reject behavior
2. **Character counter accuracy** (Property 2) — Generate arbitrary strings, verify count display and error state threshold
3. **Save button enablement** (Property 3) — Generate string pairs with various lengths, verify disabled state matches limit logic
4. **Publish button visibility** (Property 4) — Generate discordContent strings and status values, verify visibility rule
5. **Regenerate URL construction** (Property 5) — Generate announcement data objects, verify URL params match
6. **History list sort order** (Property 6) — Generate announcement lists with random creationTimes, verify rendered order
7. **Server dropdown completeness** (Property 7) — Generate guild arrays, verify dropdown options match
8. **Channel dropdown format** (Property 8) — Generate channel arrays, verify # prefix formatting

**Tag format:** `Feature: discord-announcements-update, Property {N}: {description}`

### Integration Tests

Integration tests verify the full round-trip of server actions with mocked API responses:

- Generate → navigate to detail page
- Save → API called with correct DTO
- Delete → API called → navigate to history
- Publish → API called → status updated
- Discord connectUrl → redirect to OAuth
- Discord save configuration → API called with guildId + channelId
- Auth interceptor → 401/403 → session cleared → redirect to login

### Test File Organization

```
__tests__/
├── components/
│   ├── announcement-editor.test.tsx
│   ├── character-counter.test.tsx
│   ├── delete-button.test.tsx
│   ├── discord-connect.test.tsx
│   └── discord-server-channel-config.test.tsx
├── lib/
│   ├── validations/announcement.test.ts
│   └── actions/announcements.test.ts
├── properties/
│   ├── validation.property.test.ts
│   ├── character-limits.property.test.ts
│   ├── publish-visibility.property.test.ts
│   ├── regenerate-url.property.test.ts
│   ├── history-sort.property.test.ts
│   └── discord-dropdowns.property.test.ts
└── pages/
    ├── history.test.tsx
    └── discord-settings.test.tsx
```
