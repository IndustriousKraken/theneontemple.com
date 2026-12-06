# api-client Specification

## ADDED Requirements

### Requirement: A rejection from the API client identifies the HTTP status and the backend's own message

The `Error` the API client's `fetch` wrapper rejects with for a non-OK response
SHALL carry two properties besides its `message`: `status`, the response's numeric
HTTP status, and `serverMessage`, the text the backend sent (the body's `message`,
or failing that its `error`, which is the key Coterie's error body uses).
`serverMessage` SHALL be `undefined` when the body carried neither key or did not
parse as JSON, so a caller can tell the backend's text from the wrapper's
`HTTP <status>` fallback without comparing strings.

The `message` of the rejection is unchanged: the backend's text when present,
otherwise `HTTP <status>`. A caller that words its own fallback for a particular
status, as the join form does for a 409, reads `status` and `serverMessage`;
every other caller is unaffected.

#### Scenario: A rejection with a backend message carries the status and that message

- **GIVEN** the backend responds with status `409` and the JSON body
  `{ "error": "That username is already taken." }`
- **WHEN** a request is made through the API client's `fetch` wrapper
- **THEN** the promise rejects with an `Error` whose `status` is `409` and whose
  `serverMessage` and `message` are both `That username is already taken.`

#### Scenario: A rejection without a backend message has no serverMessage

- **GIVEN** the backend responds with status `409` and a body that is an empty
  JSON object or does not parse as JSON
- **WHEN** a request is made through the API client's `fetch` wrapper
- **THEN** the promise rejects with an `Error` whose `status` is `409`, whose
  `serverMessage` is `undefined`, and whose `message` is `HTTP 409`
