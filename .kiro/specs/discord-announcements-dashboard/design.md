# Design Document: Discord Announcements Dashboard

## Overview

The Discord Announcements Dashboard is a Next.js 16 (App Router) web application that enables authenticated users to generate AI-powered announcements for a Discord server, preview generated content, publish to a configured channel, and review announcement history. The application wraps a pre-generated NSwag API client layer (`services/generated/AnnouncementsAPI.ts`) providing announcement CRUD, generation, publishing, and authentication endpoints.

The frontend uses a stateless JWT session approach: Server Actions handle login/register by calling the backend API, then encode a signed JWT into an HTTP-only cookie using the `jose` library. A `proxy.ts` file (Next.js 16's replacement for middleware.ts) protects routes by inspecting the cookie on every request.

Key design decisions:
- **Stateless sessions via JWT cookies** — avoids server-side session storage; session expiry is encoded in the token
- **Server Actions for auth mutations** — login, register, logout run server-side to keep secrets out of the browser
- **React Context for client-side auth state** — lightweight; no external state management library
- **Zod for validation** — shared schemas between client and server for consistent error messaging
- **No form library** — React 19's `useActionState` provides built-in form action support with pending/error states

## Architecture

```mermaid
graph TB
    subgraph Browser
        UI[React Components]
        CTX[AuthContext]
        UI --> CTX
    end

    subgraph "Next.js Server"
        PROXY[proxy.ts - Route Protection]
        SA[Server Actions]
        API_LAYER[API Integration Layer]
        SA --> API_LAYER
    end

    subgraph "External API"
        BACKEND[ABP Backend API]
    end

    UI -->|form submissions| SA
    PROXY -->|reads cookie| SA
    PROXY -->|redirects unauthenticated| UI
    API_LAYER -->|HTTP via generated clients| BACKEND
    SA -->|sets/clears JWT cookie| Browser
```

### System Flow

1. User submits login/register form → Server Action validates with Zod → calls generated API client → on success sets JWT cookie → redirects to dashboard
2. On every navigation, `proxy.ts` checks for valid JWT cookie → redirects to `/login` if missing/expired
3. Dashboard pages call Server Actions or use `fetch` in Server Components → API layer attaches auth token from cookie → returns data to UI
4. Client-side `AuthContext` provides user info (decoded from a non-sensitive client cookie or initial server render) for UI display (e.g., showing username, conditionally rendering logout)

## Components and Interfaces

### Route Structure

```
app/
├── (auth)/                     # Route group: unauthenticated pages
│   ├── login/
│   │   └── page.tsx            # Login form
│   ├── register/
│   │   └── page.tsx            # Registration form
│   └── layout.tsx              # Centered card layout for auth pages
├── (dashboard)/                # Route group: authenticated pages
│   ├── dashboard/
│   │   └── page.tsx            # Announcement history list
│   ├── announcements/
│   │   ├── new/
│   │   │   └── page.tsx        # Announcement form (generate)
│   │   └── [id]/
│   │       └── page.tsx        # Announcement detail/preview
│   └── layout.tsx              # Dashboard shell (nav, sidebar, logout)
├── layout.tsx                  # Root layout (fonts, globals, AuthProvider)
├── page.tsx                    # Redirect to /dashboard
└── globals.css
```

### Key Modules

| Module | Path | Responsibility |
|--------|------|----------------|
| `proxy.ts` | `/proxy.ts` | Route protection; checks JWT cookie, redirects unauth to `/login`, redirects auth away from `/login`/`/register` |
| Auth Actions | `/lib/actions/auth.ts` | Server Actions: `loginAction`, `registerAction`, `logoutAction` |
| Announcement Actions | `/lib/actions/announcements.ts` | Server Actions: `generateAction`, `publishAction`, `fetchAnnouncementsAction`, `fetchAnnouncementAction` |
| API Layer | `/lib/api/client.ts` | Factory creating configured `AnnouncementClient`, `LoginClient`, `AccountClient` instances with auth headers |
| Session Utils | `/lib/session.ts` | `createSession(token)`, `getSession()`, `deleteSession()` using `jose` for JWT sign/verify and cookies API |
| Validation Schemas | `/lib/validations/` | Zod schemas for login, register, announcement forms |
| AuthContext | `/lib/context/auth-context.tsx` | React Context providing `{ user, isAuthenticated }` to client components |
| UI Components | `/components/` | Reusable UI: Button, Input, Select, DatePicker, Card, Alert, LoadingSpinner |

### Component Hierarchy

```mermaid
graph TD
    RootLayout --> AuthProvider
    AuthProvider --> AuthLayout["(auth) Layout"]
    AuthProvider --> DashLayout["(dashboard) Layout"]
    
    AuthLayout --> LoginPage
    AuthLayout --> RegisterPage
    
    DashLayout --> NavBar
    DashLayout --> DashboardPage
    DashLayout --> NewAnnouncementPage
    DashLayout --> AnnouncementDetailPage
    
    DashboardPage --> AnnouncementList
    AnnouncementList --> AnnouncementCard
    
    NewAnnouncementPage --> AnnouncementForm
    
    AnnouncementDetailPage --> AnnouncementPreview
    AnnouncementDetailPage --> PublishButton
```

### Server Action Interfaces

```typescript
// lib/actions/auth.ts
type AuthFormState = {
  errors?: Record<string, string[]>;
  message?: string;
  success?: boolean;
};

async function loginAction(prevState: AuthFormState, formData: FormData): Promise<AuthFormState>;
async function registerAction(prevState: AuthFormState, formData: FormData): Promise<AuthFormState>;
async function logoutAction(): Promise<void>;
```

```typescript
// lib/actions/announcements.ts
type AnnouncementFormState = {
  errors?: Record<string, string[]>;
  message?: string;
  data?: AnnouncementDto;
};

async function generateAction(prevState: AnnouncementFormState, formData: FormData): Promise<AnnouncementFormState>;
async function publishAction(announcementId: string, channelId: string): Promise<{ success: boolean; message?: string }>;
async function fetchAnnouncementsAction(): Promise<AnnouncementDto[]>;
async function fetchAnnouncementAction(id: string): Promise<AnnouncementDto | null>;
```

### Authentication Flow

```mermaid
sequenceDiagram
    participant User
    participant Browser
    participant Proxy as proxy.ts
    participant SA as Server Action
    participant API as Backend API

    User->>Browser: Submit login form
    Browser->>SA: loginAction(formData)
    SA->>SA: Validate with Zod
    SA->>API: LoginClient.login(UserLoginInfo)
    API-->>SA: AbpLoginResult (result=_1)
    SA->>SA: Sign JWT with jose
    SA->>Browser: Set HTTP-only cookie + redirect /dashboard
    Browser->>Proxy: GET /dashboard
    Proxy->>Proxy: Verify JWT cookie
    Proxy-->>Browser: Allow (valid session)
    Browser->>User: Render dashboard
```

### Session Expiry Handling

When any API call returns a 401, the API integration layer:
1. Catches the 401 response
2. Clears the session cookie
3. Redirects to `/login` with a `?expired=true` query param
4. The login page reads this param to display a "Session expired" message

## Data Models

### Session Token Payload (JWT)

```typescript
interface SessionPayload {
  sub: string;          // user identifier (username or email)
  iat: number;          // issued at
  exp: number;          // expiration (e.g., 24 hours)
}
```

### Form Validation Schemas (Zod)

```typescript
// lib/validations/auth.ts
import { z } from "zod";

export const loginSchema = z.object({
  userNameOrEmailAddress: z.string().min(1, "Username or email is required"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().optional(),
});

export const registerSchema = z.object({
  userName: z.string().min(3, "Username must be at least 3 characters").max(128, "Username cannot exceed 128 characters"),
  emailAddress: z.string().email("Invalid email address").max(256, "Email cannot exceed 256 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  appName: z.string().min(1, "App name is required"),
});
```

```typescript
// lib/validations/announcement.ts
import { z } from "zod";

export const announcementSchema = z.object({
  title: z.string().min(1, "Title is required").max(100, "Title cannot exceed 100 characters"),
  eventType: z.coerce.number().int().min(0).max(9),
  tone: z.coerce.number().int().min(0).max(3),
  eventDate: z.coerce.date().refine((d) => d >= new Date(new Date().toDateString()), {
    message: "Event date must be today or later",
  }),
  roughNotes: z.string().max(2000, "Notes cannot exceed 2000 characters").optional().or(z.literal("")),
});
```

### Mapped Display Types

```typescript
// lib/types/announcement.ts

export const EVENT_TYPE_LABELS: Record<number, string> = {
  0: "Clan War",
  1: "CWL",
  2: "Raid Weekend",
  3: "Clan Games",
  4: "League Promotion",
  5: "Trophy Push",
  6: "Friendly War",
  7: "Donation Event",
  8: "Base Review",
  9: "Other",
};

export const TONE_LABELS: Record<number, string> = {
  0: "Professional",
  1: "Casual",
  2: "Hype",
  3: "Urgent",
};

export const STATUS_LABELS: Record<number, string> = {
  1: "Draft",
  2: "Generated",
  3: "Published",
};
```

### API Integration Layer

```typescript
// lib/api/client.ts
import axios from "axios";
import { AnnouncementClient, LoginClient, AccountClient } from "@/services/generated/AnnouncementsAPI";

const API_BASE_URL = process.env.API_BASE_URL || "";

function createAuthenticatedInstance(token?: string) {
  const instance = axios.create({
    baseURL: API_BASE_URL,
    timeout: 30000,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  return instance;
}

export function getAnnouncementClient(token?: string) {
  return new AnnouncementClient(API_BASE_URL, createAuthenticatedInstance(token));
}

export function getLoginClient() {
  return new LoginClient(API_BASE_URL, axios.create({ baseURL: API_BASE_URL }));
}

export function getAccountClient() {
  return new AccountClient(API_BASE_URL, axios.create({ baseURL: API_BASE_URL }));
}
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Registration schema accepts all valid inputs

*For any* registration input where userName is between 3 and 128 non-whitespace characters, emailAddress is a valid email up to 256 characters, password is at least 6 characters, and appName is non-empty, the registration validation schema SHALL accept the input without errors.

**Validates: Requirements 1.2**

### Property 2: Registration schema rejects invalid inputs

*For any* registration input where at least one required field (userName, emailAddress, password, appName) is empty or contains only whitespace, the registration validation schema SHALL reject the input and produce an error referencing each invalid field.

**Validates: Requirements 1.3**

### Property 3: Login schema rejects empty credentials

*For any* login input where userNameOrEmailAddress is empty/whitespace, password is empty/whitespace, or both are empty/whitespace, the login validation schema SHALL reject the input and produce errors referencing each missing field.

**Validates: Requirements 2.2**

### Property 4: Announcement schema accepts all valid inputs

*For any* announcement form input where title is 1-100 characters, eventType is an integer 0-9, tone is an integer 0-3, eventDate is today or later, and roughNotes is either absent or at most 2000 characters, the announcement validation schema SHALL accept the input without errors.

**Validates: Requirements 4.2**

### Property 5: Announcement schema rejects invalid inputs

*For any* announcement form input where at least one of these conditions holds — title is empty or exceeds 100 characters, eventType is outside 0-9, tone is outside 0-3, eventDate is before today, or roughNotes exceeds 2000 characters — the announcement validation schema SHALL reject the input and produce an error referencing the invalid field(s).

**Validates: Requirements 4.5, 4.6**

### Property 6: Announcement list sort order

*For any* list of AnnouncementDto objects with varying eventDate values, sorting the list by eventDate descending SHALL produce a sequence where each element's eventDate is greater than or equal to the next element's eventDate.

**Validates: Requirements 7.1**

### Property 7: Announcement display conditional publishedAt

*For any* AnnouncementDto, the display representation SHALL include title, eventType, eventDate, and status. The publishedAt field SHALL be included if and only if the announcement's status equals AnnouncementStatus._3 (Published).

**Validates: Requirements 7.2**

## Error Handling

### Error Categories

| Category | Source | Handling Strategy |
|----------|--------|-------------------|
| Validation Error | Zod schema parse failure | Return field-level errors to the form via `useActionState` |
| Domain Error | API 400 response (e.g., duplicate username) | Extract `RemoteServiceErrorResponse.error.message` and display as form-level error |
| Auth Error | API 401/403 response | Clear session cookie, redirect to `/login?expired=true` |
| Network Error | Axios timeout or connection failure | Display generic "Could not connect to server" message, preserve form state |
| Server Error | API 500 response | Display "Something went wrong" message with retry option |

### Error Flow

```mermaid
graph TD
    ACTION[Server Action Called] --> VALIDATE{Zod Validation}
    VALIDATE -->|Invalid| RETURN_ERRORS[Return field errors]
    VALIDATE -->|Valid| API_CALL[Call API Client]
    API_CALL -->|Success| HANDLE_SUCCESS[Process response]
    API_CALL -->|401/403| AUTH_ERROR[Clear session + redirect /login]
    API_CALL -->|400| DOMAIN_ERROR[Extract & display server message]
    API_CALL -->|500| SERVER_ERROR[Display generic error + retry]
    API_CALL -->|Timeout/Network| NETWORK_ERROR[Display connection error]
```

### Specific Error Handling Rules

1. **Form validation errors**: Return immediately before API call. Errors are field-level objects keyed by field name.
2. **Login failure (non-_1 result)**: Display the `description` field from `AbpLoginResult` directly — the backend provides human-readable messages.
3. **Publish timeout (30s)**: Use `AbortController` with a 30-second timeout. On abort, display timeout-specific message.
4. **Logout failure**: Always clear local state regardless of API response. The user must never remain "stuck" in an authenticated state.
5. **Session expiry during use**: Any 401 from the API layer triggers global redirect. The API integration layer wraps all calls to detect this.

## Testing Strategy

### Unit Tests (Example-based)

- **Auth Server Actions**: Mock API clients, test login success/failure paths, register success/domain-error paths, logout cleanup
- **Announcement Server Actions**: Mock AnnouncementClient, test generate/publish happy paths and error handling
- **Session utilities**: Test `createSession`/`getSession`/`deleteSession` with mock cookies
- **Component rendering**: Test that forms render correct fields, preview shows content, detail shows all fields
- **Error display**: Test each error category renders appropriate UI feedback

### Property-Based Tests

Property-based testing is appropriate for this feature because the validation schemas are pure functions with clear input/output behavior and a large input space (strings of varying length, dates, numeric enums).

**Library**: `fast-check` (TypeScript-native, integrates with Vitest)

**Configuration**:
- Minimum 100 iterations per property test
- Each test tagged with: `Feature: discord-announcements-dashboard, Property {N}: {description}`

**Properties to implement**:
1. Registration schema: valid inputs accepted (Property 1)
2. Registration schema: invalid inputs rejected (Property 2)
3. Login schema: empty credentials rejected (Property 3)
4. Announcement schema: valid inputs accepted (Property 4)
5. Announcement schema: invalid inputs rejected (Property 5)
6. Announcement list sorting: descending eventDate order (Property 6)
7. Announcement display: conditional publishedAt rendering (Property 7)

### Integration Tests

- **Proxy route protection**: Verify unauthenticated requests redirect to `/login`
- **Authenticated user redirect**: Verify auth users on `/login`/`/register` redirect to `/dashboard`
- **API client integration**: Verify generated clients communicate correctly with a mock server
- **End-to-end flows**: Login → generate → preview → publish → history (using test environment)

### Test File Structure

```
__tests__/
├── properties/
│   ├── validation.property.test.ts     # Properties 1-5
│   └── announcements.property.test.ts  # Properties 6-7
├── unit/
│   ├── actions/
│   │   ├── auth.test.ts
│   │   └── announcements.test.ts
│   ├── session.test.ts
│   └── components/
│       ├── login-form.test.tsx
│       ├── announcement-form.test.tsx
│       └── announcement-list.test.tsx
└── integration/
    ├── proxy.test.ts
    └── api-client.test.ts
```
