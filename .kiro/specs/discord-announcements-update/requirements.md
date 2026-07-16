# Requirements Document

## Introduction

This specification defines the updates to the existing Next.js announcements frontend application. The updates introduce an editable announcement detail page with save/delete/publish actions, character-limited content fields, a dedicated announcement history list page, a Discord settings page for OAuth connection and channel configuration, and refined publishing behavior with proper error handling. The existing create flow and authentication system remain in place with minor adjustments.

## Glossary

- **Announcement_App**: The Next.js App Router frontend application for creating, editing, and publishing clan announcements
- **Create_Form**: The page at /announcements/new where users input announcement parameters and trigger AI generation via the backend API
- **Detail_Editor**: The page at /announcements/[id] that displays all announcement fields, allows editing, and provides save/publish/delete actions
- **History_Page**: The page at /announcements that lists all announcements with summary information
- **Discord_Settings_Page**: The page at /settings/discord where users connect their Discord account and configure server/channel for publishing
- **API_Client**: The NSwag-generated TypeScript client (AnnouncementClient, DiscordClient) used to call the .NET backend
- **AnnouncementDto**: The data transfer object returned by the API containing all announcement fields (id, title, eventType, eventDate, tone, roughNotes, discordContent, clanMailContent, clanChatContent, status, creationTime, publishedAt)
- **UpdateAnnouncementDto**: The DTO sent to the API when saving edits (title, eventType, eventDate, tone, roughNotes, discordContent, clanMailContent, clanChatContent)
- **ClashEventType**: Enum with values 1-10 representing CWL, Clan Games, Raid Weekend, Regular War, Giveaway, Recruitment, Game Update, Summer Jam, Hammer Jam, Other
- **AnnouncementTone**: Enum with values 1-4 representing Professional, Friendly, Competitive, Funny
- **AnnouncementStatus**: Enum with values 1-3 representing Draft, Generated, Published
- **DiscordClient**: The NSwag-generated client for Discord OAuth and configuration endpoints (connectUrl, completeConnection, servers, channels, saveConfiguration)
- **Character_Counter**: A UI component that displays current character count relative to the maximum allowed for a text field
- **Publish_Action**: The act of sending announcement content to Discord via the backend publish endpoint

## Requirements

### Requirement 1: Announcement Creation Form

**User Story:** As a clan leader, I want to fill out announcement parameters and generate AI content, so that I can create announcements quickly without writing them manually.

#### Acceptance Criteria

1. THE Create_Form SHALL display the following input fields: title (text input, required, maximum 100 characters), eventType (dropdown, required), eventDate (date picker, required), tone (dropdown, required), and roughNotes (textarea, optional, maximum 2000 characters)
2. THE Create_Form SHALL display ClashEventType values as a dropdown with user-friendly labels (CWL, Clan Games, Raid Weekend, Regular War, Giveaway, Recruitment, Game Update, Summer Jam, Hammer Jam, Other)
3. THE Create_Form SHALL display AnnouncementTone values as a dropdown with user-friendly labels (Professional, Friendly, Competitive, Funny)
4. WHEN the user submits the form with all required fields populated and passing validation (title 1-100 characters, eventType between 1-10, tone between 1-4, eventDate today or later, roughNotes max 2000 characters), THE Create_Form SHALL call the AnnouncementClient generate method with a CreateAnnouncementDto
5. WHILE the generate API call is in progress, THE Create_Form SHALL display a loading indicator and disable the submit button
6. WHEN the generate API call succeeds, THE Announcement_App SHALL navigate to /announcements/{id} where id is the returned announcement identifier
7. IF the generate API call fails, THEN THE Create_Form SHALL display the error message extracted from the API response body above the form fields
8. IF form validation fails on submit, THEN THE Create_Form SHALL display an error message adjacent to each invalid field indicating the specific validation failure, without calling the API
9. WHEN the Create_Form loads with query parameters (title, eventType, tone, eventDate, roughNotes), THE Create_Form SHALL pre-fill the corresponding input fields with those parameter values

### Requirement 2: Announcement Detail Editor

**User Story:** As a clan leader, I want to view and edit all fields of a generated announcement, so that I can refine content before publishing.

#### Acceptance Criteria

1. WHEN the Detail_Editor loads, THE Detail_Editor SHALL call the AnnouncementClient announcementGET method with the route parameter id
2. WHILE the initial announcementGET call is in progress, THE Detail_Editor SHALL display a loading state
3. WHEN the announcementGET call succeeds, THE Detail_Editor SHALL populate and display all AnnouncementDto fields: title, eventType, eventDate, tone, roughNotes, discordContent, clanMailContent, clanChatContent, status, creationTime, and publishedAt
4. THE Detail_Editor SHALL render title, eventType, eventDate, tone, roughNotes, discordContent, clanMailContent, and clanChatContent as editable fields
5. THE Detail_Editor SHALL render status, creationTime, and publishedAt as read-only display values
6. THE Detail_Editor SHALL display ClashEventType and AnnouncementTone fields as dropdowns with user-friendly labels matching the Create_Form
7. WHEN the user clicks Save, THE Detail_Editor SHALL call the AnnouncementClient announcementPUT method with the announcement id and an UpdateAnnouncementDto containing the edited field values
8. WHILE the save API call is in progress, THE Detail_Editor SHALL display a loading state and disable the Save button
9. WHEN the save API call succeeds, THE Detail_Editor SHALL display a success feedback message
10. IF the save API call fails, THEN THE Detail_Editor SHALL display an error message derived from the API response
11. IF the announcementGET call fails with a non-404 error, THEN THE Detail_Editor SHALL display an error message derived from the API response
12. IF the announcement is not found (API returns 404), THEN THE Detail_Editor SHALL display a "not found" message with a link back to the History_Page

### Requirement 3: Announcement Deletion

**User Story:** As a clan leader, I want to delete announcements I no longer need, so that I can keep my announcement list clean.

#### Acceptance Criteria

1. IF the announcement status is Draft or Generated (not Published), THEN THE Detail_Editor SHALL display a Delete button
2. WHEN the user clicks Delete, THE Detail_Editor SHALL display a confirmation dialog with options to confirm or cancel the deletion
3. WHEN the user confirms deletion, THE Detail_Editor SHALL call the AnnouncementClient announcementDELETE method with the announcement id
4. WHEN the delete API call succeeds, THE Announcement_App SHALL navigate to /announcements
5. IF the delete API call fails, THEN THE Detail_Editor SHALL display an error message derived from the API response
6. WHILE the delete API call is in progress, THE Detail_Editor SHALL disable the Delete button and show a loading state
7. WHEN the user cancels the confirmation dialog, THE Detail_Editor SHALL close the dialog and take no further action

### Requirement 4: Character Limits

**User Story:** As a clan leader, I want to see character counts and limits on content fields, so that I can ensure my messages fit within platform constraints.

#### Acceptance Criteria

1. THE Detail_Editor SHALL display a Character_Counter for the clanMailContent field showing the current character count and the 256 maximum in the format "{count}/{max}"
2. THE Detail_Editor SHALL display a Character_Counter for the clanChatContent field showing the current character count and the 128 maximum in the format "{count}/{max}"
3. THE Detail_Editor SHALL NOT display a character limit for the discordContent field
4. IF the clanMailContent length exceeds 256 characters, THEN THE Detail_Editor SHALL disable the Save button
5. IF the clanChatContent length exceeds 128 characters, THEN THE Detail_Editor SHALL disable the Save button
6. IF the clanMailContent length exceeds 256 characters, THEN THE Detail_Editor SHALL display the Character_Counter for clanMailContent in an error state
7. IF the clanChatContent length exceeds 128 characters, THEN THE Detail_Editor SHALL display the Character_Counter for clanChatContent in an error state
8. WHEN both clanMailContent and clanChatContent are within their respective character limits, THE Detail_Editor SHALL enable the Save button

### Requirement 5: Announcement Publishing

**User Story:** As a clan leader, I want to publish my announcement to Discord, so that my clan members receive the notification.

#### Acceptance Criteria

1. IF the discordContent field contains at least one non-whitespace character AND the announcement status is not Published, THEN THE Detail_Editor SHALL display a Publish button
2. WHEN the user clicks Publish, THE Detail_Editor SHALL call the AnnouncementClient publish method with the announcement id
3. WHILE the publish API call is in progress, THE Detail_Editor SHALL display a loading state and disable the Publish button
4. WHEN the publish API call succeeds, THE Detail_Editor SHALL display a success message and update the displayed status to Published
5. IF the publish API call fails and the error message indicates a Discord configuration issue, THEN THE Detail_Editor SHALL display the error message with a link to /settings/discord
6. IF the publish API call fails for a reason other than Discord configuration, THEN THE Detail_Editor SHALL display an error message derived from the API response
7. WHILE the announcement status is Published, THE Detail_Editor SHALL hide the Publish button and the Delete button

### Requirement 6: Announcement Regeneration

**User Story:** As a clan leader, I want to regenerate an announcement with the same parameters, so that I can get a different AI-generated result without re-entering all fields.

#### Acceptance Criteria

1. IF the announcement status is Draft or Generated (not Published), THEN THE Detail_Editor SHALL display a Regenerate button
2. WHEN the user clicks Regenerate, THE Announcement_App SHALL navigate to /announcements/new with query parameters pre-filled from the current announcement: title, eventType, tone, eventDate, and roughNotes
3. THE Regenerate action SHALL NOT call any API method to modify or delete the existing announcement

### Requirement 7: Announcement History List

**User Story:** As a clan leader, I want to see all my announcements in a list, so that I can quickly find and manage them.

#### Acceptance Criteria

1. WHEN the History_Page loads, THE History_Page SHALL call the AnnouncementClient announcementAll method
2. THE History_Page SHALL display each announcement showing title, eventType (mapped via EVENT_TYPE_LABELS), eventDate (formatted in the user's locale), status (mapped via STATUS_LABELS), and publishedAt (formatted in the user's locale, or a dash when null)
3. THE History_Page SHALL sort announcements by creationTime in descending order (newest first)
4. WHEN the user clicks an announcement in the list, THE Announcement_App SHALL navigate to /announcements/{id}
5. THE History_Page SHALL display a "Create Announcement" button that navigates to /announcements/new
6. WHILE the list API call is in progress, THE History_Page SHALL display a loading state
7. IF the list API call fails, THEN THE History_Page SHALL display an error message derived from the API response and a retry button that re-invokes the announcementAll method
8. IF the list API call returns zero announcements, THEN THE History_Page SHALL display an empty state message with a link to /announcements/new to create the first announcement

### Requirement 8: Discord Settings - OAuth Connection

**User Story:** As a clan leader, I want to connect my Discord account, so that the application can access my servers and channels for publishing.

#### Acceptance Criteria

1. WHEN the Discord_Settings_Page loads and no "connected=true" query parameter is present, THE Discord_Settings_Page SHALL display a "Connect Discord" button
2. WHEN the user clicks "Connect Discord", THE Discord_Settings_Page SHALL call the DiscordClient connectUrl method
3. WHILE the connectUrl API call is in progress, THE Discord_Settings_Page SHALL display a loading state and disable the "Connect Discord" button
4. WHEN the connectUrl call succeeds, THE Discord_Settings_Page SHALL redirect to the returned URL value using window.location.href
5. WHEN the user returns to the application with a "connected=true" query parameter, THE Discord_Settings_Page SHALL display a success message indicating the connection was established
6. WHEN the user returns with "connected=true", THE Discord_Settings_Page SHALL call the DiscordClient servers method to load available servers
7. IF the connectUrl API call fails, THEN THE Discord_Settings_Page SHALL display an error message derived from the API response
8. IF the servers API call (triggered after connection) fails, THEN THE Discord_Settings_Page SHALL display an error message indicating the server list could not be loaded, with a retry option

### Requirement 9: Discord Settings - Server and Channel Configuration

**User Story:** As a clan leader, I want to select which Discord server and channel to publish to, so that announcements reach the correct audience.

#### Acceptance Criteria

1. WHEN servers are loaded successfully, THE Discord_Settings_Page SHALL display a dropdown listing each server by its name
2. IF the servers response returns an empty array, THEN THE Discord_Settings_Page SHALL display the message "No eligible Discord servers found" and hide the server dropdown
3. WHEN the user selects a server, THE Discord_Settings_Page SHALL call the DiscordClient channels method with the selected guild id
4. WHEN channels are loaded successfully, THE Discord_Settings_Page SHALL display a dropdown listing each channel with its name prefixed by "#"
5. IF the channels response returns an empty array, THEN THE Discord_Settings_Page SHALL display a message indicating no channels are available for the selected server
6. THE Discord_Settings_Page SHALL disable the Save button until both a server and a channel are selected
7. WHEN the user clicks Save with both a server and channel selected, THE Discord_Settings_Page SHALL call the DiscordClient saveConfiguration method with the selected guildId and channelId
8. WHILE any Discord Settings API call is in progress, THE Discord_Settings_Page SHALL display a loading state and disable all interactive controls (dropdowns and buttons)
9. WHEN the saveConfiguration call succeeds, THE Discord_Settings_Page SHALL display a success message indicating the configuration was saved
10. IF the saveConfiguration call fails, THEN THE Discord_Settings_Page SHALL display an error message derived from the API response
11. IF the channels API call fails, THEN THE Discord_Settings_Page SHALL display an error message derived from the API response and retain the current server selection

### Requirement 10: Authentication and Session Handling

**User Story:** As a clan leader, I want my session to be maintained securely, so that I can use the application without repeated logins.

#### Acceptance Criteria

1. THE Announcement_App SHALL include an Authorization header with "Bearer {access_token}" on every API request made through the API_Client
2. IF any API call returns a 401 or 403 status, THEN THE Announcement_App SHALL clear the session cookie and redirect to /login?expired=true
3. THE Announcement_App SHALL use the existing session management system (cookie-based JWT containing the backend access token) with a session duration of 24 hours
4. THE API_Client SHALL enforce a request timeout of 30 seconds per API call

### Requirement 11: UX Consistency

**User Story:** As a clan leader, I want consistent feedback for all actions, so that I always know what is happening in the application.

#### Acceptance Criteria

1. WHILE any API call is in progress, THE Announcement_App SHALL display an inline loading indicator adjacent to or within the triggering control
2. WHILE any API call is in progress, THE Announcement_App SHALL disable the triggering control to prevent duplicate submissions
3. WHEN any API call succeeds and produces a user-visible state change, THE Announcement_App SHALL display a success message that remains visible for at least 3 seconds or until the user dismisses it
4. IF any API call fails, THEN THE Announcement_App SHALL display an error message derived from the API response body, visible until the user dismisses it or initiates a new action on the same control
5. THE Announcement_App SHALL NOT silently discard API errors or substitute mock data for missing API responses

### Requirement 12: Navigation Structure

**User Story:** As a clan leader, I want clear navigation between application sections, so that I can move efficiently between creating, viewing, and configuring announcements.

#### Acceptance Criteria

1. THE Announcement_App SHALL display a navigation bar in the dashboard layout containing links to /announcements (History_Page), /announcements/new (Create_Form), and /settings/discord (Discord_Settings_Page)
2. WHEN a user visits /dashboard, THE Announcement_App SHALL redirect to /announcements via a server-side redirect
3. THE Detail_Editor SHALL provide a back link to /announcements
4. THE Announcement_App SHALL visually indicate the currently active navigation item corresponding to the current route
