# AnimoEvents — DLSU Campus Events & Activities Hub

**Course:** CBAPDEV (Web Application Development) — Section X21, Term 1 AY 2026–2027  
**Department:** Department of Software Technology, College of Computer Studies, De La Salle University  
**Instructor:** Asst. Prof. Arren Matthew C. Antioquia (`arren.antioquia@dlsu.edu.ph`)

AnimoEvents is a campus event bulletin board and personal calendar for DLSU Manila and Laguna students, faculty, and accredited organizers. Users can discover public and audience-targeted events, RSVP directly, join event discussion threads, save bookmarks with personal notes, and track their schedule on a monthly calendar.

## Group 4 Members & Module Ownership

- **Arron Baranquil** — Authentication, User Profiles & Validation (`model/User.js`, `controllers/authUserController.js`, `routes/authUserRoutes.js`, `middleware/auth.js`, `middleware/validators.js`, `views/login.hbs`, `views/logout.hbs`, `views/register.hbs`, `views/profile.hbs`, `views/profile-edit.hbs`)
- **Laurence Benjamin Diaz** — Home Feed, Event CRUD, Lifecycle & Discussion Threads (`model/Event.js`, `model/manilaTime.js`, `controllers/eventController.js`, `routes/eventRoutes.js`, `views/index.hbs`, `views/event-details.hbs`, `views/event-create.hbs`, `views/event-edit.hbs`)
- **Alaine Carlo Magdaluyo** — Event Search & Filters, RSVP Logic, Calendar & Organizers (`controllers/discoveryController.js`, `controllers/returnPath.js`, `routes/discoveryRoutes.js`, `public/js/main.js`, `views/events.hbs`, `views/calendar.hbs`, `views/organizer.hbs`)
- **John Michael Sumilang** — Event Bookmarks, Seed Dataset, Layout & Server Setup (`app.js`, `model/db.js`, `model/constants.js`, `model/Bookmark.js`, `model/seedData.js`, `model/seed.js`, `controllers/bookmarkController.js`, `routes/bookmarkRoutes.js`, `views/layouts/main.hbs`, `views/bookmarks.hbs`, `views/about.hbs`)

---

## 1. Local Setup & Running the App

### Prerequisites

- **Node.js 24 LTS** and npm
- **MongoDB Community Server** running locally on `127.0.0.1:27017`

### Steps

1. Open a terminal in the project root folder and install dependencies:
   ```bash
   npm ci
   ```

2. Create a `.env` file by copying `.env.example`:
   - **Windows Command Prompt:** `copy .env.example .env`
   - **PowerShell:** `Copy-Item .env.example .env`
   - **macOS / Linux:** `cp .env.example .env`

   The default `.env.example` configures a local demo database (`mongodb://127.0.0.1:27017/animoevents_demo`) with `NODE_ENV=development` and `DEMO_MODE=true`.

3. Check the demo settings, then seed the sample database (14 users, 12 events, 18 bookmarks, and 61 thread posts):
   ```bash
   npm run seed -- --check
   npm run seed
   ```
   Seeding requires `NODE_ENV=development`, `DEMO_MODE=true`, and an empty MongoDB database on the local machine. If `animoevents_demo` already contains data, choose a new database name such as `animoevents_demo_review` in `MONGODB_URI`, then rerun both commands. If the preflight reports a different configuration than `.env`, check for variables set in your terminal, which take precedence over `.env`.

4. Start the server:
   ```bash
   npm start
   ```

5. Open `http://localhost:3000` in your browser.

---

## 2. Sample Accounts for Testing

All seeded accounts use the demo password `AnimoPass123!`. You can type them manually on `/login` or use the sample account quick-fill list on the Sign In page.

| Role | Email | Suggested Flow to Test |
| --- | --- | --- |
| Undergraduate Student (CCS/ST Manila) | `miguel_tan@dlsu.edu.ph` | Search/filter events, RSVP, manage bookmarks, edit profile, view calendar |
| Senior High School Student (SHS/STEM Manila) | `sophia_sy@dlsu.edu.ph` | Check SHS-eligible targeted events and visibility rules |
| Graduate Student (CCS/IT Manila) | `hannah_reyes@dlsu.edu.ph` | View graduate-level events (e.g., Graduate Thesis Clinic) |
| Faculty (CCS/ST Manila) | `rafael.cruz@dlsu.edu.ph` | Browse and join faculty-accessible events |
| Organizer (LSCS — CCS Manila) | `lscs@dlsu.edu.ph` | Publish a new event, edit event details/status, post official host updates |

### Quick Feature Walkthrough

- **Guest vs. Signed-In Visibility:** Visit `/` and `/events` while signed out to see public university-wide events, then sign in with different student/faculty accounts to verify demographic targeting.
- **Calendar & Archive:** `/calendar` opens to the current month (Asia/Manila time). Switch to December 2026 to view upcoming seeded events, or check the Completed Archive tab on `/` for past October/November events.
- **Event Management & RSVP:** Create or edit an event as `lscs@dlsu.edu.ph`, then join, bookmark, and comment as a student account to verify live participant counters and official updates.
- **Account Lifecycle:** Register a new Student or Faculty account at `/register`, edit your college/department at `/profile/edit` to test grandfathered registrations, and test cascading account deletion at `/profile`.

---

## 3. Libraries & References

### NPM Packages & Front-End Libraries

- **express** — Web server and routing framework (`https://expressjs.com/`)
- **express-handlebars** — Handlebars view engine for layouts, partials, and helpers (`https://www.npmjs.com/package/express-handlebars`)
- **mongoose** — MongoDB ODM for schemas, validation, and queries (`https://mongoosejs.com/`)
- **bcrypt** — Password salting and hashing via Mongoose `pre('save')` hooks (`https://www.npmjs.com/package/bcrypt`)
- **express-session** — Server-side session management (`https://www.npmjs.com/package/express-session`)
- **express-validator** — Server-side form validation middleware (`https://express-validator.github.io/`)
- **dotenv** — Environment variable configuration (`https://www.npmjs.com/package/dotenv`)
- **Bootstrap 5.3.3** — Responsive layout, components, and modals served locally from `node_modules/bootstrap` (`https://getbootstrap.com/`)

### Event Cover Photos

The covers are bundled locally and licensed under the [Unsplash License](https://unsplash.com/license).

- Seminar — [Changbok Ko](https://unsplash.com/photos/F8t2VGnI47I)
- Workshop — [MJ Duford](https://unsplash.com/photos/45u1mboQtQE)
- Bazaar — [Paul Calvo](https://unsplash.com/photos/NEJ0BvtZkis)
- Competition — [VD Photography](https://unsplash.com/photos/DXjF4CxuaTg)
- General Assembly and default — [Fan xuanke](https://unsplash.com/photos/kcshd7TQ3u0)

### Generative AI Use Disclosure

In compliance with the CBAPDEV course policy and the DLSU Policies on Generative Artificial Intelligence in Higher Education, Group 4 used **Google Gemini** strictly as a supplementary learning and planning aid during development. It was used to brainstorm demographic targeting edge cases (such as preserving grandfathered event registrations after profile updates), clarify Express, Handlebars, and Mongoose documentation and syntax, and cross-check our features against the Phase 0 proposal and Phase 2 rubric. Its influence was limited to conceptual discussions and documentation reference; all schemas, routes, controllers, views, and sample data were implemented, verified against official documentation and class lectures, and tested by Group 4.

**Reference:**  
Google. (2026). *Gemini* [Large language model]. https://gemini.google.com/
