# AnimoEvents

CBAPDEV X21 · Group 4 · De La Salle University

AnimoEvents helps students and faculty find Manila and Laguna campus events, RSVP, and save notes or follow host updates. Accredited organizers publish events and choose who can see them. The team provisions organizer accounts after verifying accreditation.

## Run locally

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

## Deploy to Render and Atlas

Current app: [cbapdev-animoevents.onrender.com](https://cbapdev-animoevents.onrender.com/).

1. In Atlas, create a database user with `readWrite` access to a dedicated `animoevents_hosted` database. Include that database name in the Atlas driver URI and keep the URI private. [Atlas connection setup](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/)
2. Seed a new hosted demo database **before** connecting the public service to it. Temporarily allow your workstation IP in Atlas. From a private terminal at the project root, set `NODE_ENV=production`, `DEMO_MODE=false`, the Atlas `MONGODB_URI`, and three distinct passwords of 20–72 UTF-8 bytes in `HOSTED_STUDENT_PASSWORD`, `HOSTED_FACULTY_PASSWORD`, and `HOSTED_ORGANIZER_PASSWORD`. Run `npm run seed:hosted -- --check`, then `npm run seed:hosted`. This step is only for a new empty database. Remove the seed variables and the temporary Atlas IP rule when done.
3. Configure the existing Render web service to build with `npm ci` and start with `npm start`. Use Node 24, health check `/healthz`, and one service instance. Add the Render outbound IP ranges to Atlas. The repo also has `render.yaml` for setting up a new Blueprint service. [Render web services](https://render.com/docs/web-services) · [Outbound IP ranges](https://render.com/docs/outbound-ip-addresses)

| Render setting | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `DEMO_MODE` | `false` |
| `MONGODB_URI` | The dedicated Atlas driver URI |
| `SESSION_SECRET` | A stable random secret of at least 32 characters. Keep the existing secret during routine releases. |
| `PORT`, `HOST` | Let Render supply `PORT`. With `HOST` unset, the app binds to `0.0.0.0`. |

Production uses HTTPS-only session cookies and saves sessions in Atlas. Pages, assets, and forms share one origin. Leave hosted seed passwords off the Render service. The three hosted demo accounts are Miguel, Rafael, and LSCS. Share their private passwords with authorized testers only.

After deployment, check `/healthz`, load the public event directory, and sign in with each hosted role. Check that a temporary demo record and a signed-in session survive a restart. Remove the temporary record after testing. Submit the GitHub and live app links in AnimoSpace.

## Team and references

| Member | Area |
| --- | --- |
| Arron Baranquil | Accounts, profiles, validation, Atlas and Render deployment |
| Laurence Benjamin Diaz | Home feed, events, lifecycle, discussion |
| Alaine Carlo Magdaluyo | Browse, RSVP, calendar, organizer pages |
| John Michael Sumilang | Bookmarks, seed data, layout, server setup |

Express handles routes, Handlebars renders views, and Mongoose reads and writes MongoDB. Production sessions use `connect-mongo`. The app also uses `bcrypt`, `express-session`, `express-validator`, `dotenv`, and Bootstrap 5.3.3 with its bundled Popper. See About for package details and [photo credits](public/images/events/credits.txt) for the campus covers.

### Generative AI Use Disclosure

In compliance with the CBAPDEV course policy and the DLSU Policies on Generative Artificial Intelligence in Higher Education, Group 4 used **Google Gemini** strictly as a supplementary learning and planning aid during development. It was used to brainstorm demographic targeting edge cases (such as preserving grandfathered event registrations after profile updates), clarify Express, Handlebars, and Mongoose documentation and syntax, and cross-check our features against the Phase 0 proposal and Phase 2 rubric. Its influence was limited to conceptual discussions and documentation reference; all schemas, routes, controllers, views, and sample data were implemented, verified against official documentation and class lectures, and tested by Group 4.

**Reference:**  
Google. (2026). *Gemini* [Large language model]. https://gemini.google.com/
