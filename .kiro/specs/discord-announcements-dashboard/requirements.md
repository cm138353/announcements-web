# Requirements Document

## Introduction

A Discord bot announcement dashboard built with Next.js (App Router). The application allows authenticated users to generate AI-powered announcements for a Discord server, review generated content, and publish announcements to a pre-configured Discord channel. The dashboard also provides a history view of all announcements with their current status.

## Glossary

- **Dashboard**: The main authenticated area of the application showing announcement history and providing access to announcement generation
- **Announcement_Form**: The form interface where users input announcement details (title, event type, tone, event date, rough notes) for AI generation
- **Announcement_Preview**: The view displayed after generation showing the AI-generated Discord content with options to regenerate or publish
- **Auth_System**: The authentication subsystem handling user registration, login, and session management
- **AnnouncementClient**: The API client providing generate, announcement, announcementAll, and publish methods
- **LoginClient**: The API client providing login and logout methods
- **AccountClient**: The API client providing register, sendPasswordResetCode, verifyPasswordResetToken, and resetPassword methods
- **ClashEventType**: An enumeration (values 0-9) representing different clash event categories
- **AnnouncementTone**: An enumeration (values 0-3) representing the tone style for generated announcements
- **AnnouncementStatus**: An enumeration (values 1-3) representing the lifecycle status of an announcement
- **Authenticated_User**: A user who has successfully logged in and has a valid session

## Requirements

### Requirement 1: User Registration

**User Story:** As a new user, I want to register an account with my username, email, and password, so that I can access the announcement dashboard.

#### Acceptance Criteria

1. THE Announcement_Form SHALL be accessible only to an Authenticated_User
2. WHEN a user submits the registration form with a userName (between 3 and 128 characters), a valid emailAddress (maximum 256 characters, containing exactly one @ symbol with a non-empty local and domain part), a password (minimum 6 characters), and an appName, THE Auth_System SHALL call AccountClient.register with a RegisterDto containing those fields and redirect the user to the login page upon success
3. WHEN a user submits the registration form with any of the required fields (userName, emailAddress, password, appName) left empty or containing only whitespace, THE Auth_System SHALL display a validation error indicating which specific fields are required without calling AccountClient.register
4. IF the AccountClient.register call returns a domain error (such as duplicate username or duplicate email), THEN THE Auth_System SHALL display the error message returned by the server to the user without clearing the form fields
5. IF the AccountClient.register call fails due to a network error or unexpected server error, THEN THE Auth_System SHALL display an error message indicating the registration could not be completed and SHALL preserve the user's form input

### Requirement 2: User Login

**User Story:** As a registered user, I want to log in with my username or email and password, so that I can access the announcement dashboard.

#### Acceptance Criteria

1. WHEN a user submits credentials and LoginClient.login returns an AbpLoginResult with result equal to LoginResultType._1, THE Auth_System SHALL redirect the user to the Dashboard page
2. WHEN a user submits the login form with userNameOrEmailAddress empty, password empty, or both empty, THE Auth_System SHALL display a validation error indicating each required field that is missing, without calling LoginClient.login
3. IF LoginClient.login returns an AbpLoginResult with result not equal to LoginResultType._1, THEN THE Auth_System SHALL display the description from the AbpLoginResult as an error message to the user and remain on the login page
4. WHILE no valid session exists (no authenticated user context from a prior successful login), THE Auth_System SHALL redirect any attempt to access the Dashboard to the login page
5. IF LoginClient.login throws a network or unexpected error, THEN THE Auth_System SHALL display an error message indicating the login request could not be completed and remain on the login page

### Requirement 3: User Logout

**User Story:** As an authenticated user, I want to log out, so that my session is ended and my account is secured.

#### Acceptance Criteria

1. WHEN an Authenticated_User initiates logout, THE Auth_System SHALL call LoginClient.logout, clear the local session state (cookies, tokens, and any client-side authentication data), and redirect the user to /login within 3 seconds of the logout initiation
2. WHEN the logout call completes successfully, THE Auth_System SHALL ensure no authentication credentials remain accessible in the browser before performing the redirect to /login
3. IF LoginClient.logout fails due to a network error or server error, THEN THE Auth_System SHALL still clear the local session state and redirect the user to /login
4. WHEN the user is redirected to /login after logout, THE Auth_System SHALL ensure that using the browser back button does not restore an authenticated session

### Requirement 4: Announcement Generation

**User Story:** As an authenticated user, I want to fill out an announcement form and generate AI-powered Discord announcement content, so that I can create professional announcements without writing them manually.

#### Acceptance Criteria

1. THE Announcement_Form SHALL provide input fields for title (text, maximum 100 characters), eventType (select from ClashEventType 0-9), tone (select from AnnouncementTone 0-3), eventDate (date picker), and roughNotes (textarea, maximum 2000 characters), where title, eventType, tone, and eventDate are required fields and roughNotes is optional
2. WHEN an Authenticated_User submits the Announcement_Form with all required fields populated, THE Dashboard SHALL call AnnouncementClient.generate with a CreateAnnouncementDto and display the Announcement_Preview showing the returned discordContent, clanMailContent, and clanChatContent fields from the AnnouncementDto
3. WHILE the AnnouncementClient.generate call is in progress, THE Announcement_Form SHALL display a loading indicator and disable the submit button
4. IF the AnnouncementClient.generate call returns an error, THEN THE Announcement_Form SHALL display an error message indicating the generation failed and retain all form field values so the user can retry without re-entering data
5. WHEN the Announcement_Form is submitted with missing required fields, THE Announcement_Form SHALL display inline validation errors adjacent to each invalid field indicating which fields must be completed before submission
6. WHEN the Announcement_Form is submitted with an eventDate in the past, THE Announcement_Form SHALL display an inline validation error for the eventDate field indicating the date must be today or later

### Requirement 5: Announcement Preview and Regeneration

**User Story:** As an authenticated user, I want to review the generated announcement content and regenerate it with modifications if needed, so that I can refine the announcement before publishing.

#### Acceptance Criteria

1. WHEN generation completes successfully, THE Announcement_Preview SHALL display the discordContent field from the returned AnnouncementDto
2. THE Announcement_Preview SHALL provide a "Regenerate" action and a "Publish" action that are both visible and enabled while the preview is displayed
3. WHEN an Authenticated_User selects "Regenerate", THE Announcement_Preview SHALL navigate back to the Announcement_Form pre-filled with the previously submitted title, eventType, tone, eventDate, and roughNotes values so the user can modify them and submit again
4. WHEN generation completes successfully, THE Announcement_Preview SHALL display the announcement title and eventDate from the returned AnnouncementDto alongside the generated content
5. IF the discordContent field in the returned AnnouncementDto is empty or undefined, THEN THE Announcement_Preview SHALL display a message indicating that content generation produced no result and SHALL enable only the "Regenerate" action

### Requirement 6: Announcement Publishing

**User Story:** As an authenticated user, I want to publish a generated announcement to the Discord server, so that my clan members receive the announcement.

#### Acceptance Criteria

1. WHEN an Authenticated_User selects "Publish" on the Announcement_Preview, THE Dashboard SHALL call AnnouncementClient.publish with the announcement id and a PublishAnnouncementDto containing the channelId field
2. WHILE the AnnouncementClient.publish call is in progress, THE Announcement_Preview SHALL display a loading indicator in place of the publish button and disable all publish-related actions to prevent duplicate submissions
3. WHEN the AnnouncementClient.publish call returns a successful AnnouncementDto response, THE Dashboard SHALL display a success confirmation message for no longer than 5 seconds and navigate the user to the announcement history view
4. IF the AnnouncementClient.publish call returns a non-authorization error (e.g., 400, 404, 500), THEN THE Announcement_Preview SHALL display an error message indicating the failure reason returned by the server, preserve the current announcement preview content, and keep the publish button enabled for retry
5. IF the AnnouncementClient.publish call returns a 401 or 403 authorization error, THEN THE Dashboard SHALL redirect the user to the login view and display a message indicating that their session has expired or they lack permission to publish
6. IF the AnnouncementClient.publish call does not receive a response within 30 seconds, THEN THE Announcement_Preview SHALL abort the request, display an error message indicating a timeout occurred, and keep the publish button enabled for retry

### Requirement 7: Announcement History Dashboard

**User Story:** As an authenticated user, I want to see a list of all my announcements with their status, so that I can track what has been generated and published.

#### Acceptance Criteria

1. WHEN an Authenticated_User navigates to the Dashboard, THE Dashboard SHALL call AnnouncementClient.announcementAll and display a list of all announcements sorted by eventDate in descending order (most recent first)
2. THE Dashboard SHALL display each announcement list item with its title, eventType, eventDate, status, and publishedAt date (displayed only when status equals Published)
3. WHILE the AnnouncementClient.announcementAll call is in progress, THE Dashboard SHALL display a loading indicator
4. IF the AnnouncementClient.announcementAll call returns an error, THEN THE Dashboard SHALL display an error message indicating the announcements could not be loaded, along with a retry button that re-invokes AnnouncementClient.announcementAll when activated
5. IF the AnnouncementClient.announcementAll call returns an empty array, THEN THE Dashboard SHALL display a message indicating no announcements exist
6. WHEN an Authenticated_User selects an announcement from the list, THE Dashboard SHALL display the announcement detail view showing: title, eventType, eventDate, tone, status, roughNotes, discordContent, clanMailContent, clanChatContent, and publishedAt

### Requirement 8: Protected Routes

**User Story:** As a product owner, I want unauthenticated users to be blocked from accessing the dashboard, so that only registered users can generate and publish announcements.

#### Acceptance Criteria

1. WHILE no valid session exists (no unexpired authentication cookie or token is present), THE Auth_System SHALL redirect any request to a route other than /login or /register to the /login page within 1 second of the request
2. WHEN a session expires during use and the Auth_System receives a 401 response from the API, THE Auth_System SHALL redirect the user to the /login page and display a session-expired message
3. THE Auth_System SHALL allow unauthenticated access to the /login and /register pages only
4. WHEN an unauthenticated user is redirected to /login, THE Auth_System SHALL preserve the originally requested URL and redirect the user back to that URL upon successful authentication
5. IF an authenticated user navigates to /login or /register, THEN THE Auth_System SHALL redirect the user to the /dashboard page
