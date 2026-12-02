# AnimoEvents

CBAPDEV X21 · Group 4 · De La Salle University

AnimoEvents helps students and faculty find Manila and Laguna campus events, RSVP, and save notes or follow host updates. Accredited organizers publish events and choose who can see them. The team provisions organizer accounts after verifying accreditation.

## Run Phase 2 locally

Use Node.js 24 LTS and start MongoDB Community Server on `127.0.0.1:27017`. Run these commands from the project root in Windows Command Prompt:

```bat
npm ci
copy .env.example .env
npm run seed -- --check
npm run seed
npm start
```

Keep your existing `.env` if you already have one. The sample settings use `NODE_ENV=development`, `DEMO_MODE=true`, and `mongodb://127.0.0.1:27017/animoevents_demo`. To seed again, choose a new empty database such as `animoevents_demo_review` in `MONGODB_URI`. Terminal variables take precedence over `.env`.

Open [localhost:3000](http://localhost:3000). The seed adds 14 accounts, 12 events, 18 bookmarks, and 61 discussion posts. Use December 2026 in Calendar to see upcoming fixtures. Sign in as a student to RSVP, bookmark an event, and post a reply. Use the organizer account to create or edit an event and publish an official update.

### Local demo accounts

These accounts use `AnimoPass123!` on the local demo database only.

| Role | Email |
| --- | --- |
| Undergraduate, CCS/ST | `miguel_tan@dlsu.edu.ph` |
| Senior High School, STEM | `sophia_sy@dlsu.edu.ph` |
| Graduate, CCS/IT | `hannah_reyes@dlsu.edu.ph` |
| Faculty, CCS/ST | `rafael.cruz@dlsu.edu.ph` |
| LSCS organizer | `lscs@dlsu.edu.ph` |

## Team and references

| Member | Area |
| --- | --- |
| Arron Baranquil | Accounts, profiles, validation |
| Laurence Benjamin Diaz | Home feed, events, lifecycle, discussion |
| Alaine Carlo Magdaluyo | Browse, RSVP, calendar, organizer pages |
| John Michael Sumilang | Bookmarks, seed data, layout, server setup |

Express handles routes, Handlebars renders views, and Mongoose reads and writes MongoDB. The app also uses `bcrypt`, `express-session`, `express-validator`, `dotenv`, and Bootstrap 5.3.3 with its bundled Popper. See About for package details and [photo credits](public/images/events/credits.txt) for the campus covers.

### Generative AI Use Disclosure

In compliance with the CBAPDEV course policy and the DLSU Policies on Generative Artificial Intelligence in Higher Education, Group 4 used **Google Gemini** strictly as a supplementary learning and planning aid during development. It was used to brainstorm demographic targeting edge cases (such as preserving grandfathered event registrations after profile updates), clarify Express, Handlebars, and Mongoose documentation and syntax, and cross-check our features against the Phase 0 proposal and Phase 2 rubric. Its influence was limited to conceptual discussions and documentation reference; all schemas, routes, controllers, views, and sample data were implemented, verified against official documentation and class lectures, and tested by Group 4.

**Reference:**  
Google. (2026). *Gemini* [Large language model]. https://gemini.google.com/
