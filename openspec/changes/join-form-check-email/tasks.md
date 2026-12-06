# Tasks

The form has to be right against the live Coterie release and the next one, so
every task here removes a dependency on the response rather than adding a branch
on which release answered.

## 1. API client

- [x] 1.1 `themes/terminal/assets/js/api.js`: the `Error` rejected for a non-OK
  response carries `status` (the HTTP status) and `serverMessage` (the body's
  `message` or `error`, `undefined` when it sent neither or did not parse). Leave
  `message` exactly as it is.

## 2. Join form

- [x] 2.1 `themes/terminal/assets/js/main.js` `initSignupForm`: keep redirecting
  to `checkout_url` whenever the result carries one. Do not look at the status.
- [x] 2.2 Replace the success copy with "Check your email to continue" and a line
  saying a message went to the address entered. Same `success-message` container,
  `h3` and `p` as before; no new classes. Nothing that says or implies an account
  was created.
- [x] 2.3 Read nothing from the response body except `checkout_url`. Not
  `member_id`, not `message`.
- [x] 2.4 Add `signupErrorMessage(err)`: the backend's message when there is one;
  for a 409 without one, "That username is taken. Please choose another."; the
  existing generic fallback otherwise. The 409 wording must not mention the email.
- [x] 2.5 Leave `themes/terminal/layouts/_default/join.html` alone. It has no copy
  about what happens after submitting.

## 3. Tests

- [x] 3.1 `main.test.js`: run `api.js` and `main.js` together over a stubbed
  `fetch` and cover 201 without `checkout_url`, 201 with it, 200 with it, 200
  without it, and the live release's 201 that still carries `member_id` (must
  render identically, and neither `member_id` nor the server `message` may reach
  the page).
- [x] 3.2 `main.test.js`: 409 with a backend message, 409 with none (empty body
  and unparseable body), and 400 / 403 / 429 passing the backend message through.
- [x] 3.3 `api.test.js`: `status` and `serverMessage` on a rejection, with and
  without a backend message; `signup` POSTs JSON to `/public/signup` and resolves
  to the body unchanged.

## 4. Verify

- [x] 4.1 `npm test`: every suite that can run here passes, including the Hugo
  build tests in `build.test.js`.
- [ ] 4.2 `openspec validate join-form-check-email --strict` passes.
- [ ] 4.3 Submit the join form in a browser against a Coterie instance and read
  the success message and a 409 at desktop and mobile width.

## 5. Guest event registration

- [x] 5.1 Confirm the site does not call `POST /public/events/:id/register` or
  `POST /public/series/:id/enroll`. It does not: the calendar only links to the
  API-resolved `registration_url`. Nothing to change.
