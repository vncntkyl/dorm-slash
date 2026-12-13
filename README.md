# React + TypeScript + Vite + shadcn/ui

This is a template for a new Vite project with React, TypeScript, and shadcn/ui.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `src/components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button"
```

## Authentication

`AuthProvider` wraps the router. Components can import `useAuth` from
`@/providers/auth-provider` to access `user` (Firebase Auth), `profile`
(Firestore), `loading`, `error`, `login`, `register`, and `logout`.
`loading` covers session/profile loading; forms should track their own submission
state and catch rejected login/register/logout promises. `error` reports session
or profile subscription failures. A signed-in user without a profile has a null
`profile`; require both values when a screen needs a complete account.

```tsx
const { login, register, logout } = useAuth()
await login("user@example.com", "password")
await register({
  email: "user@example.com",
  password: "password",
  name: "Jane Doe",
  nickname: "Jane",
  mobile_number: "+639171234567",
  avatar: "jane.png", // optional filename; defaults to an empty string
})
await logout()
```

Registration creates `users/{firebaseUid}` with exactly `id`, `auth_id`, `name`, `nickname`,
`avatar`, `mobile_number`, and `status`. Both IDs use the Firebase UID. Status
starts as `active`; status changes require a trusted backend/Admin SDK. Passwords
and email are managed by Firebase Auth, not stored in the profile. Avatar upload
is separate; registration only saves the filename.

Configure the `VITE_FIREBASE_*` variables referenced in `src/firebase.ts`, enable
Email/Password in Firebase Authentication, create Firestore, and publish
`firestore.rules` in the Firebase console before using authentication. The rules
allow users to read and edit only their own profile and deny other collections
until explicit rules are added. Login and registration use TanStack React Form, Zod, and shadcn fields.

### Google sign-in

`useAuth().loginWithGoogle()` opens Firebase's Google account popup and creates
`users/{uid}` only if the profile does not already exist. Existing profile fields
are preserved. Only the login form offers **Continue with Google**. Both forms show
Sonner notifications and prevent concurrent submissions.

New Google profiles use the Google display name (or `Google user`), an empty avatar
filename, and an empty mobile number if Google does not provide one. Firestore
rules permit an empty mobile number for a Google-authenticated session; password
registration continues to require a mobile number. If profile creation fails,
the session is signed out and the Google account is retained for retry.

Enable **Google** in Firebase Console → Authentication → Sign-in method, set the
support email, and add your deployment domain (and `localhost` for development)
to Authentication → Settings → Authorized domains. Publish the updated
`firestore.rules` before testing new Google registrations. Google popup login
requires popups to be allowed. Live OAuth sign-in must be tested with your Firebase
project; it was not exercised by the local build checks.

### Nicknames

Registration requires a trimmed nickname of 1–40 characters. New Google profiles
default to the first word of the Google display name (up to 40 characters), or
`User`. Existing profiles without a nickname use the first word of their stored
name for display; this fallback does not modify stored documents. Backfill the
`nickname` field for existing Firestore users before editing those profiles under
the updated rules. Publish `firestore.rules` before using nickname registration.

### Invite profile lookup

`getInviteUser(userId)` in `src/lib/user.ts` resolves the `/invite?u=USER_ID`
parameter and returns only `{ nickname, avatar }`, or null for an invalid/missing
user. Firestore/network failures reject so the page can show a retry message.

Invite recipients read `invite_profiles/{uid}`, not private `users/{uid}` records.
Rules allow exact public lookups and deny collection listing; only the owner can
publish fields matching their private profile. Opening the personal QR dialog
publishes this projection before enabling sharing, including for older accounts.
Avatar saves update both records atomically. The avatar is a generated seed.

Publish the updated `firestore.rules` before using invitations. Existing shared
links need their owner to open the QR dialog once to create the public projection.
An invitation currently displays identity only; accepting it and adding a friend
are separate flows.

### Friends list

`getFriendships()` queries `connections` twice: once for the current user as
`sender_id`, once as `receiver_id`. It filters to accepted connections,
deduplicates the opposite user IDs, loads display profiles, and sorts by nickname.
The Friends page includes refresh, loading, empty, and error states.

Display-only profiles are stored at `users/{uid}/friend_profile/public` and contain
`name`, `nickname`, `avatar`, and a lowercase `nickname_search` field. Signed-in
users may read these records by known ID and search the `friend_profile`
collection group with a maximum of 20 results. Private user documents remain
owner-only. The auth provider republishes the display record and invite projection
atomically when the private profile changes.

Publish the updated Firestore rules before using the list. Existing users publish
their display profile when they next load/sign in to the updated app. Until then,
the list falls back to their invite avatar/nickname and marks the full name as
unavailable rather than reading private user data.

### Nickname search

Friends → Invite searches public profiles by nickname prefix, ignoring case,
after a 300 ms typing pause. Empty searches make no query and show no users;
changing or clearing the text immediately hides previous results. Names are
displayed for identification but are never searched. Selecting a match uses the
same pending-invite review as scanning or entering a personal code, including
the existing-friend check.

Deploy `firestore.rules` and `firestore.indexes.json` before using search. The
`nickname_search` field needs its ascending collection-group index. Existing
accounts become searchable after they next load/sign in to the updated app,
which republishes their public profile with the normalized nickname. No private
user collection is queried or downloaded for searching.
