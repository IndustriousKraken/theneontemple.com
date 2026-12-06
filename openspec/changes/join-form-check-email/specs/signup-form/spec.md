# signup-form Specification

## MODIFIED Requirements

### Requirement: Signup success follows the payment funnel when offered

When the signup response contains a `checkout_url`, the form SHALL redirect
the browser to it so the visitor completes the Stripe Checkout that
activates their membership. The field is the whole test: the redirect SHALL
happen whether the response status is 200 or 201. When the response carries no
`checkout_url`, the form SHALL render the check-your-email success message, again
on 200 and 201 alike; what that message may say is governed by the requirement
"A successful signup tells the visitor to check their email and claims nothing
about the account". The password field's `minlength` SHALL match the backend's
minimum (10) so the browser does not green-light passwords the backend rejects.

The password field SHALL additionally carry a **visible hint stating both
bounds** — the backend's 10-character minimum and its 128-byte maximum — so a
visitor learns the ceiling before submitting rather than by tripping it. The hint
SHALL be phrased for a reader rather than quoting the byte figure as though it
were a character count, since the two differ for any non-ASCII password.

The password field SHALL NOT carry a `maxlength` attribute.

Both `minlength` and `maxlength` count UTF-16 code units while the backend
measures UTF-8 bytes at both ends, so **neither attribute expresses the backend's
rule exactly**. That shared imprecision is not what separates them. What separates
them is what each does when it and the backend disagree:

- `minlength` **blocks submission and says so.** The browser shows its own
  message, the visitor sees it, and the entered value is never altered. The worst
  case is a visible false rejection the visitor can respond to.
- `maxlength` **silently clips the value.** A visitor pasting a longer password
  from a password manager would have it truncated with no notification, on a
  **masked** field where the loss is invisible, then submit and store a credential
  they never chose — and be unable to sign in afterwards.

A control that fails loudly and non-destructively is acceptable at this
precision; one that fails silently by mutating the visitor's credential is not.
That is the whole of the distinction, and it is why `minlength` stays and
`maxlength` is excluded.

Client-side length feedback, if provided, SHALL be non-destructive: it MAY warn
that the entered value exceeds the ceiling, measuring UTF-8 byte length so it
agrees with the backend, and SHALL NOT alter, clip, or block the input. The
backend check remains the enforcement; everything on this page is advisory.

The markup SHALL record why no `maxlength` is present, so the omission reads as
deliberate and is not "corrected" by a later contributor.

#### Scenario: Payment-mode signup redirects to checkout

- **GIVEN** the backend responds to signup with a `checkout_url`
- **WHEN** the form submission succeeds
- **THEN** the browser navigates to that URL

#### Scenario: A checkout URL is honoured on either success status

- **GIVEN** the backend responds to signup with status 200 or with status 201,
  and the body carries a `checkout_url`
- **WHEN** the form submission succeeds
- **THEN** the browser navigates to that URL in both cases, and no success
  message is rendered over the form

#### Scenario: Approval-mode signup keeps the email message

- **GIVEN** the backend responds to signup without a `checkout_url`
- **WHEN** the form submission succeeds
- **THEN** the success message directs the visitor to check their email

#### Scenario: The password ceiling is visible before submitting

- **WHEN** a visitor reaches the password field on the join form
- **THEN** a visible hint SHALL state both the minimum and the maximum, so the
  ceiling is known without submitting the form to discover it

#### Scenario: A pasted over-length password is not clipped

- **WHEN** a visitor pastes a password longer than the backend ceiling into the
  password field
- **THEN** the full value SHALL remain in the field and be submitted as entered;
  no `maxlength` SHALL truncate it, and the backend's rejection message SHALL be
  what informs the visitor

#### Scenario: Client-side length feedback measures the backend's unit

- **WHEN** the form warns that a password is too long
- **THEN** it SHALL measure UTF-8 byte length rather than character count, so the
  warning agrees with the backend's rule, and SHALL leave the entered value
  unchanged

## ADDED Requirements

### Requirement: A successful signup tells the visitor to check their email and claims nothing about the account

The join form SHALL NOT treat a successful `POST /public/signup` as proof that an
account was created. Coterie answers a signup naming an already-registered email
exactly as it answers a new one, and tells the real owner by email instead, so a
success status says only that the request was accepted.

When a successful response carries no `checkout_url`, the form SHALL replace
itself with a message that, in substance, tells the visitor to check their email
to continue. That message SHALL NOT state or imply that an account was created,
and SHALL NOT vary with, or otherwise depend on, the account being new.

The message SHALL be the site's own fixed copy. The form SHALL NOT render the
response's `message`, and SHALL NOT read `member_id` or any other field of the
response body apart from `checkout_url`. `member_id` is present in the body from
older Coterie releases and absent from newer ones, and older releases word their
`message` as a successful registration; the site and the API are deployed at
different times, so the rendered outcome SHALL be identical against either.

The message SHALL be presented with the form's existing success markup, a
`success-message` container holding a heading and a paragraph, and SHALL
introduce no new styling.

#### Scenario: A 201 without a checkout URL asks the visitor to check their email

- **GIVEN** the backend responds to signup with status 201 and a body that carries
  no `checkout_url`
- **WHEN** the form submission succeeds
- **THEN** the form is replaced by a message telling the visitor to check their
  email to continue, and that message SHALL NOT say an account was created
- **AND** the message SHALL NOT offer a portal login link, which a visitor who
  has not yet verified their email could not use

#### Scenario: A 201 that still carries member_id renders the same message

- **GIVEN** an older Coterie release responds to signup with status 201 and a body
  carrying `member_id` and a `message` announcing a successful registration
- **WHEN** the form submission succeeds
- **THEN** the form renders exactly what it renders for a body with neither, and
  neither the `member_id` nor the response's `message` SHALL appear on the page

#### Scenario: An unverified owner retrying a payment-mode signup is told to check their email

- **GIVEN** an applicant who has not verified their email submits a payment-mode
  signup again, and the backend responds with status 201 (status 200 from an older
  release) and no `checkout_url`
- **WHEN** the form submission succeeds
- **THEN** the form renders the same check-your-email message as for any other
  success without a `checkout_url`

### Requirement: A signup conflict is reported as a taken username

The join form SHALL treat a 409 from `POST /public/signup` as meaning that the
requested username is taken, and as meaning nothing else. An already-registered
email does not produce one, because it is answered like a new signup; older
Coterie releases did return 409 for that case as well, with a generic message that
names neither field.

When a failed signup response carries a message from the backend, the form SHALL
show that message as sent. When a 409 carries none, the form SHALL show a default
that says the username is taken, and that default SHALL NOT assert anything about
the email address or about an account already existing. The site SHALL NOT add a
claim of its own about the email to any signup error.

Signup failures with any other status, including 400 (validation), 403 (bot
challenge) and 429 (rate limit), SHALL keep showing the backend's message, and
SHALL NOT be given the username wording.

Every signup error SHALL be presented in the form's existing error element (class
`form-error error`), with the form left in place and the submit button re-enabled
so the visitor can correct the field and retry.

#### Scenario: A 409 with a backend message shows that message

- **GIVEN** the backend responds to signup with status 409 and a body carrying a
  message
- **WHEN** the form submission fails
- **THEN** the form's error element shows that message unchanged, the form stays
  in place, and the submit button is enabled again

#### Scenario: A 409 without a backend message says the username is taken

- **GIVEN** the backend responds to signup with status 409 and no message, or a
  body that does not parse
- **WHEN** the form submission fails
- **THEN** the error says the username is taken and invites another choice, and
  SHALL NOT mention the email address or an existing account

#### Scenario: An older release's generic duplicate message is shown as sent

- **GIVEN** an older Coterie release responds with status 409 and its generic
  already-exists message, which it returns for a duplicate email and a duplicate
  username alike
- **WHEN** the form submission fails
- **THEN** the form shows that message unchanged and adds no wording of its own

#### Scenario: Validation, bot-challenge and rate-limit errors are unchanged

- **GIVEN** the backend responds to signup with status 400, 403 or 429 and a
  message
- **WHEN** the form submission fails
- **THEN** the form's error element shows the backend's message, and the username
  wording SHALL NOT be used
