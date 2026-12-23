# From a sign-in form to a seat reservation

Keep [CampusFlow](http://localhost:3000) open beside the code. The simplest way to learn this project is to follow one student through the app.

## 1. Start with the browser

Open [Create account](http://localhost:3000/auth?mode=signup). Look at [app/auth/form.tsx](../app/auth/form.tsx). The same React component can show sign-in, signup, forgotten password or password update. The mode determines the labels and inputs. When you submit, the form creates a FormData object. The busy flag disables another submission while the first one is in progress.

**Try it** · Type a short password on the signup form. The browser checks its length. The server repeats validation because someone can call the server without using the form.

## 2. See what Supabase does

Open [app/auth/actions.ts](../app/auth/actions.ts). A Next.js Server Action runs on the server. The signup branch sends the email and password to Supabase Auth and puts the supplied name in user metadata. Supabase manages password storage and verification. The campus tables have no password column.

With email confirmation enabled, the student opens a link in the same browser that started signup. The link brings a short-lived code to [app/auth/callback/route.ts](../app/auth/callback/route.ts). The server exchanges the code for a session using the verifier the browser received earlier. This is called PKCE. If Supabase sends the student to the site root, [app/page.tsx](../app/page.tsx) forwards the code to the callback. Password reset uses the same mechanism and opens a new-password form.

**Try it** · Sign up with your Supabase project team email. If a link fails, check the Site URL, allowed redirects and spam folder. Use the same browser profile and origin throughout. The default email sender has strict delivery and rate limits. [Supabase SMTP setup](https://supabase.com/docs/guides/auth/auth-smtp) covers delivery to other students.

## 3. Understand why refreshing keeps you signed in

[app/supabase.ts](../app/supabase.ts) builds a separate server client for each request. Session cookies are HTTP-only. JavaScript running in the page does not need to read them. [proxy.ts](../proxy.ts) refreshes authentication on page requests and forwards refreshed cookies. [Supabase's Next.js guide](https://supabase.com/docs/guides/auth/server-side/nextjs) explains this design.

[app/page.tsx](../app/page.tsx) asks Supabase for the verified user. Only a display name, email and role are needed by the profile UI. Open the initials menu to rename yourself or change your password. Sign out and the local session ends. Saved activity stays in PostgreSQL for your next login.

## 4. Follow a bookmark across devices

Click the bookmark on an event. [app/components.tsx](../app/components.tsx) renders the card. [app/discover.tsx](../app/discover.tsx) calls changeEvent in [app/actions.ts](../app/actions.ts). The request carries the event identifier, the desired kind of activity and whether to add or remove it. It never takes a student ID from a form.

PostgreSQL reads the current user with auth.uid(). A primary key on event, student and activity kind prevents duplicate bookmarks. The campus_events function returns attendance totals and that student's own flags. A second browser signed in to the same account will see the same bookmark after loading the page. A different student has a separate list.

## 5. Learn the difference between identity and access

Authentication asks who is signed in. Authorization asks what that person can do. Knowing an event ID should never let a student edit another organizer's listing.

- The [first migration](../supabase/migrations/20261222065944_campus_activity.sql) creates private tables and sample events.
- The [hosting migration](../supabase/migrations/20261222070427_hosting.sql) adds the queue, tickets, organizer ownership, team board and final access functions. Row-level security is enabled. Direct table access is denied. Narrow database functions perform the allowed operations.
- The [moderation migration](../supabase/migrations/20261222071326_moderation.sql) checks admin permission against the server-managed account record. Editing your display name or profile metadata cannot grant the role.

**Try it** · Create an event in Hosting. Log in as a second student in another browser profile. They can register, but only the creator sees the event editor and check-in controls. A trusted admin has a separate cancellation action.

## 6. Explain the race condition in an interview

Suppose a workshop has 29 registrations and a capacity of 30. Two students read the page at the same time. Both see one spot. If the app blindly accepts each click, it sells 31 seats.

The database function takes a row lock on the event with SELECT FOR UPDATE. One request proceeds. The next waits, counts registrations after the first transaction finishes and sees a full workshop. The second student can choose to wait. Cancellation acquires the same lock and promotes the oldest waiting record in the same transaction.

Read [tests/accounts.spec.ts](../tests/accounts.spec.ts) to see three browser sessions reproduce this situation. The test checks the outcome instead of assuming which student wins.

## 7. Connect attendance, teams and recommendations

[app/event-detail.tsx](../app/event-detail.tsx) switches between registration, waitlist and ticket controls. [app/participation.tsx](../app/participation.tsx) renders the QR code locally. The code contains a random ticket ID. Treat it like a physical ticket. A host can scan it or type the code. PostgreSQL checks ownership, the event ID, registration and previous attendance. The first valid scan records a timestamp. A repeat scan cannot inflate the count.

The same file contains the team board. Share only a handle you want fellow registrants to see. Removing the listing or cancelling your spot removes the post.

[app/recommend.ts](../app/recommend.ts) counts words across events and gives rarer terms more weight. It builds a vector for each event and combines the vectors from your saved and registered events. The Recommended sort ranks other events by similarity. This is a content-based recommender. It does not require a paid model API.

## 8. Make the portfolio personal

Publish a real activity you plan to organize, replace sample artwork with photos you have permission to use, and document one piece of feedback from a classmate. For a first interview, demonstrate the last-seat test and explain why the database is responsible for the seat limit.
