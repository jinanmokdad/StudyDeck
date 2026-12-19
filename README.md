# StudyDeck

StudyDeck is my coursework tracker for university students: assignments, quizzes, projects and exams in one list, with the most urgent work on top. I built it with React Native, Expo and Expo Router for CSC 0279 Mobile Application Development.

In Project 1 the app used mock data and AsyncStorage. For the final project it's a full-stack app:
- **Real accounts:** you register and log in with your own email and password.
- **Your own data:** your coursework is saved in a **PostgreSQL** database through my own **Express + Prisma** API.
- **Private:** each user only sees and changes their own coursework.

## Repositories

| Part | Repository |
|---|---|
| Mobile app (this repo) | `https://github.com/jinanmokdad/StudyDeck` |
| Backend API | `https://github.com/jinanmokdad/StudyDeckAPI` |

## Why I made it

My deadlines are always spread over Moodle, the syllabi, WhatsApp groups and announcements in class. StudyDeck puts them in one place. For each item I save the course, due date, grade weight and status (To do, In progress or Done), and the list shows how many days are left, with anything due in 3 days or less in red.

---

## How to run everything

You need **Node.js 22.18+** (I used Node 24), a **PostgreSQL** database (I used **Supabase**, as in class), and **Expo Go** on your phone.

### 1. Backend (StudyDeckAPI)

```bash
cd StudyDeckAPI
npm install
cp .env.example .env          # Windows: copy .env.example .env
```

Fill in `.env`:
- `DATABASE_URL`: the Supabase **Session pooler** connection string (port 5432), with your database password in it
- `JWT_SECRET`: a long random string
- `JWT_EXPIRES_IN`: e.g. `12h`
- `PORT`: `3000`

The backend README explains each one.

Prepare the database, generate the Prisma Client, and start the API:

```bash
npx prisma db push        # creates the User and Coursework tables
npx prisma generate       # generates the Prisma Client
npm run seed              # optional: two test accounts with sample data
npm run dev               # API on http://localhost:3000
```

### 2. Mobile app (this repo)

```bash
cd StudyDeck
npm install
cp .env.example .env          # Windows: copy .env.example .env
```

Set `EXPO_PUBLIC_API_URL` in `.env` to where the phone can reach the API (see the next section). Then start Expo:

```bash
npx expo start
```

Scan the QR code with the iPhone Camera, or from Expo Go on Android. If you change `.env`, restart Expo with `npx expo start -c` so the new address is picked up.

### 3. Pointing the app at the API

The phone has to reach the computer that runs the backend. Set `EXPO_PUBLIC_API_URL` in the app's `.env`:

| Where the app runs | `EXPO_PUBLIC_API_URL` |
|---|---|
| **Physical phone on the same Wi-Fi** | `http://<your computer's IP>:3000` (Windows: run `ipconfig` and use the **IPv4 Address**, e.g. `http://192.168.1.10:3000`) |
| Android emulator | `http://10.0.2.2:3000` |
| iOS simulator / web | `http://localhost:3000` |
| Phone that can't reach the computer directly | A public tunnel to port 3000, e.g. run `npx cloudflared tunnel --url http://localhost:3000` and use the `https://….trycloudflare.com` address it prints |

If you leave it empty, the app uses the computer that Expo is running on, on port 3000. That works on the same Wi-Fi with `npx expo start`, but not with `--tunnel`.

**Things that helped me on Windows:**
- Set the Wi-Fi network to **Private** (Settings → Network & Internet → Wi-Fi → your network).
- When Windows Firewall asks about Node.js, click **Allow**.
- Test the address from the phone first: open `http://<IP>:3000` in Safari. It should show `{"message":"StudyDeck API is running!"}`.

### 4. Accounts for testing

- **Create your own:** in the app, tap **Create an account**.
- **Or use the seed accounts** (after `npm run seed` in the backend):

| Email | Password |
|---|---|
| `student@studydeck.com` | `study2026` |
| `maya@studydeck.com` | `study2026` |

Logging in as both shows that each user only sees their own coursework.

**Tested on:** Expo Go on an **iPhone 13 (iOS 26.6.1)**, Expo SDK 58. The backend ran locally on Windows (Node.js 22.14), the database on Supabase, and the phone reached the API through a Cloudflare quick tunnel (`npx cloudflared tunnel --url http://localhost:3000`). I used Expo Go, not a development build.

---

## What the app does

**Screens (8):** Welcome, Create account, Log in, My Coursework, Details, Add, Edit, Profile.

**Accounts**
- **Create account:**
  - The form needs your name, email, password and the password again.
  - It's checked with **Zod** first: the password needs at least 8 characters, and the two passwords must match.
  - Then `POST /users` creates the account. The API checks the same rules again, hashes the password with **bcrypt**, and returns a clear error if the email is already registered.
- **Log in:**
  - `POST /auth` compares the password with the saved hash and returns a **JWT**.
  - A wrong email or password shows "Invalid email or password."
  - The last email you used is filled in for you; that's the only thing kept in AsyncStorage.
- **Login state:**
  - `AuthContext` keeps the logged-in user and the token and shares them with every screen.
  - The app screens are inside `Stack.Protected` and only open while there's a token.
  - Every API request sends `Authorization: Bearer <token>`.
- **Log out** (on Profile) clears the user, the token and the coursework list, and goes back to Log in. Back can't return into the app.
- If the token expires, the API answers 401. The app logs you out and says why.

**Coursework (all through the API)**
- **List:** `GET /coursework` shows only your items.
  - Counts for To do, In progress and Done.
  - Search by title or course, and filter by status.
  - Pull down to refresh.
- **Details:** `GET /coursework/:id` loads the latest version, with a countdown, weight, status and notes.
- **Add and edit:** `POST` and `PATCH` use the same form, checked with Zod in the app and again on the server.
  - Server errors appear on the form, for example "You already have … in this course."
- **Quick status button** on Details: To do → In progress → Done.
- **Delete:** asks for confirmation first, then `DELETE /coursework/:id`.
- Every change comes back from the database and updates the list, the details and the counts together. After restarting the app and the backend, everything is still there, including an empty list.

**Feedback**
- **Loading:** spinners while the list loads and on buttons while a request is running.
- **Empty and no results:** "No coursework yet" for an empty list, and "No matching coursework" when a search finds nothing.
- **Errors:** messages under each field for invalid input, and a clear message when the server can't be reached, with **Try again**.
- **Success:** a green banner after adding, saving, deleting, changing status or creating an account.

## API endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `POST` | `/users` | No | Register |
| `POST` | `/auth` | No | Log in → `{ token, user }` |
| `GET` | `/users/me` | Bearer token | Logged-in user's profile |
| `GET` | `/coursework` | Bearer token | My coursework (`?search=`, `?status=`) |
| `GET` | `/coursework/:id` | Bearer token | One item (only if it's mine) |
| `POST` | `/coursework` | Bearer token | Create |
| `PATCH` | `/coursework/:id` | Bearer token | Update (only if it's mine) |
| `DELETE` | `/coursework/:id` | Bearer token | Delete (only if it's mine) |

Another user's item returns **403**. A missing item returns **404**, invalid input **400**, a duplicate email or title **409**, and a missing or expired token **401**. The backend README has the full details.

## Database

One **User** has many **Coursework** items (`Coursework.userId` → `User.id`). Email is unique, and a user can't have two items with the same title in the same course.

![Database diagram](docs/database-diagram.png)

## Screen flow

![Screen flow](docs/screen-flow.png)

## How the app code is organised

```
src/
  app/                    screens (Expo Router routes only)
    _layout.jsx           providers + Stack (protected screens need a token)
    index.jsx             Welcome
    register.jsx          Create account
    login.jsx             Log in
    coursework.jsx        My Coursework (list, search, filter)
    details/[id].jsx      Details (status, edit, delete)
    add.jsx, edit/[id].jsx
    profile.jsx           Profile and Log out
  api/
    client.js             apiRequest: JSON, Bearer token, timeout, ApiError
    authApi.js            POST /users, POST /auth
    courseworkApi.js      coursework endpoints + label ↔ enum conversion
  config/api.js           works out the API address (EXPO_PUBLIC_API_URL)
  context/
    AuthContext.jsx       logged-in user and token (Context API)
    CourseworkContext.jsx the user's coursework from the API
    FeedbackContext.jsx   success / error banners
  components/             reusable UI (buttons, inputs, card, form, dialog…)
  storage/preferences.js  remembers the last email (AsyncStorage)
  validation/             Zod schemas for login, register and coursework
  utils/dates.js          days left, formatting
docs/                     diagrams and screenshots
```

Form values and errors stay inside each screen or form. The logged-in user and token are in `AuthContext`, and the coursework list is in `CourseworkContext`, so every screen shows the same data.

## Screenshots

| Welcome | Register errors | Passwords don't match | Email already used |
|---|---|---|---|
| ![](docs/screenshots/01-welcome.png) | ![](docs/screenshots/02-register-errors.png) | ![](docs/screenshots/03-register-mismatch.png) | ![](docs/screenshots/04-register-duplicate.png) |

| Log in after register | Wrong password | Empty list | Add |
|---|---|---|---|
| ![](docs/screenshots/05-login-after-register.png) | ![](docs/screenshots/06-login-wrong.png) | ![](docs/screenshots/07-empty-list.png) | ![](docs/screenshots/08-add-filled.png) |

| Added | Duplicate title (from the API) | Details | Edit error |
|---|---|---|---|
| ![](docs/screenshots/09-list-after-add.png) | ![](docs/screenshots/10-add-duplicate.png) | ![](docs/screenshots/11-details.png) | ![](docs/screenshots/12-edit-error.png) |

| Saved | Status changed | Delete confirmation | After delete |
|---|---|---|---|
| ![](docs/screenshots/13-details-after-edit.png) | ![](docs/screenshots/14-status-changed.png) | ![](docs/screenshots/15-delete-confirm.png) | ![](docs/screenshots/16-after-delete.png) |

| Profile | Logged out | Seed account | Search |
|---|---|---|---|
| ![](docs/screenshots/17-profile.png) | ![](docs/screenshots/18-after-logout.png) | ![](docs/screenshots/19-seeded-list.png) | ![](docs/screenshots/20-search.png) |

| No results | Filter | Second user (own data only) |
|---|---|---|
| ![](docs/screenshots/21-no-results.png) | ![](docs/screenshots/22-filter.png) | ![](docs/screenshots/23-second-user.png) |

## Known limitations

- **You log in again after restarting the app.** The token is kept in memory only, not saved on the phone. Your coursework is safe in the database.
- **The backend runs locally,** so the phone must be able to reach the computer (same Wi-Fi, or a tunnel).
- **Due dates are typed** as `YYYY-MM-DD` instead of picked from a calendar.
- **No sharing** of coursework between users, no password reset, and no reminders before deadlines.
- **No undo** after deleting. The confirmation dialog is the safeguard.

## How I used AI

> ****

I used an AI assistant only when I encountered error codes or errors while developing the project. I used it to help me understand what the errors meant and how to resolve them. All the project code, backend implementation, app screens, diagrams, and README were developed by me.

I set up Supabase, ran the backend and the app myself, and tested everything on my iPhone using Expo Go.

## Submitted version

- App (StudyDeck): commit **`a508f62673a365a4ec7543e30909d4c16fac7ad7`** (tagged `v2.0-final`)
- Backend (StudyDeckAPI): commit **`db0035791bfbff2f18dda1b52059bf7dd429dbed`** (tagged `v2.0-final`)

The submitted ZIP contains these versions of both projects. The only commit after the app commit adds this section to the README.
