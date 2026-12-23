# Google sign-in and email delivery

Google OAuth lets a student choose a Google account and sign in without a CampusFlow password. It works independently of SMTP, which Supabase uses to deliver email confirmations and password resets.

## 1. Set up Google sign-in

1. Open **Authentication → Sign In / Providers → Google** in Supabase. Copy the callback URL. It looks like `https://<project-ref>.supabase.co/auth/v1/callback`.
2. In [Google Auth Platform](https://console.cloud.google.com/auth/clients), select the project and set up branding with an app name and support email. Choose an external audience for students from different institutions. Request only the basic email, profile and OpenID scopes.
3. Create a **Web application** client. Add your site origin, such as `https://campusflow-vivek.vercel.app`, under authorized JavaScript origins. Add `http://localhost:3000` if you test locally. Use the URL copied from Supabase for the authorized redirect URI.
4. Enter the client ID and secret directly in the Supabase Google settings. Enable the provider and save. Keep the secret in Supabase and out of source control, browser code and chat.
5. In Supabase **URL Configuration**, allow the app callback for each environment, such as `https://campusflow-vivek.vercel.app/auth/callback` and `http://localhost:3000/auth/callback`. Match each app's `SITE_URL` to its origin.

Google sends the result to Supabase first. Supabase sends a one-time code to [the CampusFlow callback](../app/auth/callback/route.ts). The server exchanges that code for a session using a verifier from the browser that started sign-in.

**Check it** · Open `/auth` in a private window. Choose **Continue with Google**, cancel once, then try again and complete sign-in. Save an event, sign out and sign back in to check that it is still saved. Check Google's audience and publishing settings before inviting others. See the [Supabase Google guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).

## 2. Deliver email confirmations and resets

1. Verify a sender with your SMTP provider and obtain its SMTP host, port, username and SMTP password or key.
2. In Supabase **Authentication → Emails → SMTP Settings**, enable custom SMTP. Set the sender name to CampusFlow, enter the verified address and connection details, then save. Keep email confirmation enabled.
3. Disable link tracking for authentication emails so links arrive unchanged. Check Supabase authentication rate limits and the provider's sending allowance.
4. Create an account using a test inbox you control outside the Supabase team. Open its confirmation link in the same browser profile. Sign out, select **Forgot password?** and verify that the reset link opens the password update form.

The default sender only delivers to project team members. For delivery issues, check Supabase Auth logs and the mail provider's delivery log. See the [Supabase SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp).
