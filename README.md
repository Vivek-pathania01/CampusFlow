# CampusFlow

**[Open the live demo](https://campusflow-vivek.vercel.app)** · [Browse a sample event](https://campusflow-vivek.vercel.app/?event=hack)

A student club has one seat left and two people hit Register together. CampusFlow gives one student a pass, lets the other join the queue, and automatically promotes the next person if a place opens up.

You can browse the catalog without an account. Saving, hosting and registration require sign-in. The demo uses Supabase’s default mail service, so confirmation emails are limited to project team members.

![CampusFlow event discovery](docs/discover.webp)

[Mobile layout](docs/mobile.png) · [Account screen](docs/account.webp) · [How sign-in works](docs/walkthrough.md)

## What you can do

- **Students** can filter events by date, club or available seats, save a shortlist, register and add a calendar entry. The bell shows schedule changes and registration status. My Events holds private QR passes.
- **Teams** can post skills and a contact handle to an event board. Only registered participants can open the board. Posting is optional.
- **Organizers** can publish a free event, edit its details, cancel it, track turnout and scan tickets. Every signed-in student can host. Only the creator manages the event and its attendance.
- **Admins** can cancel a listing across the campus. Admin permission comes from a server-managed role. No account gets it on signup.

The Recommended sort builds a word-frequency profile from saved and registered events, then ranks new descriptions by similarity. It runs in the browser. [Read the ranking code](app/recommend.ts).

## Start locally

Use Node.js 24 and npm. After cloning, run

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Without a database the app shows a read-only sample catalog. The seven sample events include fictional attendance counts and generated illustrations and photos. Newly published events start empty.

## Connect a fresh Supabase project

1. Create a Supabase project. Apply the files in [supabase/migrations](supabase/migrations) in filename order, once, using the SQL Editor. If the project already has these migrations, skip this step.
2. Copy [.env.example](.env.example) to `.env.local`. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` from the project Connect panel. The app only accepts a publishable key beginning with `sb_publishable_`. Keep all local configuration out of Git.
3. In Authentication, enable Email and set Site URL to `http://localhost:3000`. Allow the redirect `http://localhost:3000/auth/callback`. Set `SITE_URL` to the same site origin. Restart the dev server.
4. Open [Create account](http://localhost:3000/auth?mode=signup). Use a project team email for testing and open the confirmation link in the same browser. Configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) before inviting other students. The default sender is restricted to project members.
5. Optional Google sign-in requires [Google OAuth setup](https://supabase.com/docs/guides/auth/social-login/auth-google). Put the OAuth client ID and secret into the Google provider settings in Supabase, then set `GOOGLE_AUTH_ENABLED=true` and restart. Google redirects to the Supabase callback. Supabase redirects to the app callback.
6. For optional moderation, use a trusted Supabase admin environment to set `app_metadata.campus_role` to `admin` for a verified staff account. Sign in again. Never grant permissions through editable user metadata.

## Test the seat allocation

Publish a one-seat event in Hosting. Open it in two separate signed-in browser profiles. Have both register, then have the second student join the waitlist. Cancel the first registration. Refresh My Events in the second profile to see the new QR pass. An organizer can scan it once or paste its code. Repeating the scan returns “Already checked in.”

### Automated checks

Run these commands with Chrome installed. The production build must exist before Playwright starts the test server.

```sh
npm run typecheck
npm run build
npm test
```

The default suite runs without credentials. The [live integration test](tests/accounts.spec.ts) requires a disposable Supabase project and three distinct, confirmed test accounts. Supply `CAMPUS_TEST_USERS` to the test process as a JSON array of three objects with `email` and `password` fields. Avoid recording credentials in shell history. The test publishes and cancels an event, leaving a cancelled record in the test project. GitHub Actions runs the credential-free suite on pushes and pull requests.

## Deployment notes

The [live site](https://campusflow-vivek.vercel.app) runs on Vercel Hobby. For an existing linked checkout, run `npx vercel deploy --prod --verify` to publish a new production build. Set `SITE_URL` to the public HTTPS origin or let the app use Vercel’s production domain. Keep the Supabase configuration in Vercel’s production environment.

Use a Next.js host with a Node runtime. Configure the same environment variables in the host, set the production HTTPS origin in both Site URL settings, and allow its exact callback path in Supabase. Run a sign-up and password reset smoke test with the production domain. Phone cameras require HTTPS outside localhost.

CampusFlow uses India Standard Time. Registration closes at the end of the listed day. Calendar links suggest an editable one-hour slot. Capacity is fixed after publishing. In-app status refreshes on focus, navigation and every minute while active. Sample events expire relative to the first migration. Publish new events through Hosting to keep the catalog current.

This is a portfolio application. For a wider campus rollout, configure email delivery, review moderation and organizer eligibility with the institution, and plan data retention for voluntary team posts.
