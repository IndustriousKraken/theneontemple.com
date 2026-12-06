# join-form-check-email

## Why

The join form reads more into Coterie's signup response than the response
guarantees, and the next Coterie release removes what it was leaning on.

1. **201 no longer proves an account was created.** A signup naming an email that
   is already registered is answered exactly like a new signup, and the real owner
   is told by email instead. The form's success message says "Welcome to Neon
   Temple! Your account has been created", which becomes a statement the site
   cannot back.
2. **The response body no longer carries `member_id`.** Nothing on the site reads
   it today; this change writes that down so nothing starts to.
3. **409 now means only "that username is taken".** The release that is live also
   returns 409 for an already-registered email, with a generic message. Under the
   new contract that case never reaches the form as an error. When a 409 arrives
   with no message the form currently shows "HTTP 409".
4. **A payment-mode retry by an owner who has not verified their email returns 201
   with no `checkout_url`** (it was 200). That is the ordinary check-your-email
   outcome and must be shown as such.

`checkout_url` is unchanged in meaning: a returning, verified applicant in payment
mode resuming checkout gets one, and the form redirects to it. 400 (validation),
403 (bot challenge) and 429 (rate limit) are unchanged.

### Both contracts at once

The site and the API are deployed at different times, so the form has to be
correct against the live release and the next one, in either order. That rules
out branching on the release. It is satisfied by having the form depend on less:

- act on `checkout_url` when it is present, whatever the success status;
- otherwise show one fixed check-your-email message, reading nothing from the
  body, so a body with `member_id` and a body without it render identically;
- on an error, show the backend's message when it sent one, and word the site's
  own 409 fallback about the username only.

Against the live release the only visible difference is the success copy, which
is accurate there too: a new applicant does have to check their email.

## What Changes

- **Success copy.** With no `checkout_url`, the form shows "Check your email to
  continue" and a line saying a message was sent to the address entered, in the
  existing `success-message` markup. "Welcome" and "Your account has been
  created" are removed. The portal login link stays; it claims nothing about the
  account.
- **Redirect.** Unchanged in code, now specified as status-independent: a
  `checkout_url` is followed on 200 and on 201.
- **409 fallback.** A 409 with no backend message reads "That username is taken.
  Please choose another." A 409 with a message shows that message, as before.
- **API client.** The `Error` rejected for a non-OK response gains `status` and
  `serverMessage`, so the form can tell the backend's text from the client's
  `HTTP <status>` filler. Its `message` is unchanged, so no other caller moves.
- **Tests.** Each response case is pinned by running the real `api.js` and
  `main.js` together over a stubbed `fetch`: 201 with and without `checkout_url`,
  200 with and without it, the live release's 201 that still carries `member_id`,
  409 with and without a message, and 400 / 403 / 429.

## Out of scope: guest event registration

The same Coterie release changes `POST /public/events/:id/register` and
`POST /public/series/:id/enroll` to always answer `check_email`. This site calls
neither. The calendar only links to the `registration_url` the events API
resolves (see the `event-registration` capability), and the registration form
itself is hosted by Coterie. No change is needed here, and none is made.

## Impact

- **Spec:** `signup-form`: one MODIFIED requirement (the redirect is
  status-independent; the success message is governed by the new requirement) and
  two ADDED (what the success message may claim; how a conflict is reported).
  `api-client`: one ADDED requirement (`status` / `serverMessage` on rejections).
- **Code:** `themes/terminal/assets/js/main.js` (`initSignupForm`, new
  `signupErrorMessage`), `themes/terminal/assets/js/api.js` (`fetch` wrapper).
  No template, CSS or content change: `join.html` describes nothing about what
  happens after submitting.
- **Tests:** `main.test.js`, `api.test.js`.
- **Deploy order:** none required. The site change is safe to ship before or
  after the Coterie release.
