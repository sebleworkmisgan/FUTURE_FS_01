# Seblework Portfolio

Portfolio website + admin dashboard (Node.js, Express, MySQL/TiDB).

## Folder structure

```
server.js            Express server and all API routes
db.js                Database connection (uses isrgrootx1.pem for TiDB SSL)
migrate.js           Creates/updates tables and the first admin (runs on every start)
passwords.js         Password hashing (scrypt)
database/schema.sql  Table definitions
scripts/setup-db.js  Optional: creates tables and adds the starter projects
isrgrootx1.pem       TiDB SSL certificate
.env.example         Copy to .env and fill in
public/              The website
  index.html, css/, js/, assets/
  admin/             The admin dashboard
    login.html  dashboard.html  projects.html  messages.html  profile.html
    css/admin.css
    js/common.js  dashboard.js  projects.js  messages.js  profile.js  login.js  password-toggle.js
```

## Run

1. Copy `.env.example` to `.env` and fill it in.
2. `npm install`
3. `npm run setup-db` (first time only: adds your starter projects)
4. `npm start`
5. Website: http://localhost:5000  Admin: http://localhost:5000/admin

## Admin features

- Login with username or email. Show/hide eye icon on every password field.
- **Profile:** change username, email and password (current password required).
- **Dashboard:** statistics, the 4 newest projects, unread messages first, then the most recent messages.
  "View all projects" and "View all messages" open the full pages.
- **Projects:** add, edit, delete. Edit/Delete is the ⋮ dropdown beside each title.
- **Messages:** folders Inbox / Archived / Spam / Blocked. A dropdown beside each message has
  Reply, Archive, Mark as spam, Block sender and Delete. "Mark as read" appears only on unread messages.
- **Bell icon:** badge with the unread count; click it to list the new messages.
- Blocking a sender discards their future contact-form messages.
- Every new contact-form message is also emailed to the admin email saved on the Profile page (the server sends it using GMAIL_USER and GMAIL_APP_PASSWORD from `.env`).
- **Reply from Gmail:** reply to the alert email and it goes straight to the visitor.
- **Reply from the dashboard:** Actions → Reply sends the visitor an email (with their original message quoted). When the visitor answers, it lands in the admin's inbox.
- On start the terminal shows `Email: connected as ...` or why Gmail login failed.

## AI assistant ("Ask AI about me")

A chat button on the homepage answers visitors' questions about you using Google Gemini.

1. Get a free key at https://aistudio.google.com/apikey
2. Put it in `.env` as `GEMINI_API_KEY=...` and restart. The terminal shows `AI assistant: on`.
3. It answers only from the `PROFILE` text in `server.js` (education, skills, experience, contact) plus the published projects in your database, so edit `PROFILE` to change what it knows.
4. It remembers the last few messages, so follow-up questions work.
5. Limits: 10 questions per minute per visitor, 200 per day in total.

## Notes

- Changing the password signs out every other browser.
- Never commit `.env`.
