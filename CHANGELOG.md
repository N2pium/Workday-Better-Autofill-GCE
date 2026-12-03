# Changelog

## Next release (not yet versioned)

### New

- **Where each application stands.** In Applications, tap a job to open its stages (Applied, Screening,
  Interview, Offer) with the date it reached each one. "Move to" advances it in one tap. A rejected or
  withdrawn application shows the stage where it stopped. Stages reached before this release have no date.
- **Redesigned web dashboard** in the same brown and gold design, with a headline from your own numbers,
  "Where they stand" and per-week charts that follow light and dark.

### Store listing

- New screenshots and promo tile in the flat design (`design/store/v21-*`), built from real captures with
  made-up data (`tools/store-preview/`, `design/build-store-shots.py`).

## 2.1.0 — 2026-11-27

Everything planned for 2.0.1, plus a redesigned side panel.

### New

- **A new look.** Flat brown and gold design, with Apple system fonts (your system's own font elsewhere).
  It adds no network requests.
- **Dark mode.** Settings → Appearance has Dark mode and Match my computer. The Draft panel on job forms
  follows the same setting, and the web dashboard has its own Theme button.
- **Clearer Profile.** Sections fold into one-line summaries. Work eligibility answers are switches.
- **Applications search and filters** by status (Applied, Interviewing, Offer, Closed).
- **Settings regrouped**: account first, deletes last.
- **Every action answers back.** Autofill shows progress and then a clear "Filled 23 of 26". Saves and copies
  confirm in place. Deletes ask in place instead of in a browser pop-up. The system's reduce-motion setting
  turns all animation off.

### From 2.0.1

- Autofill fixes since 2.0, always-on profile sync, signed field-mapping updates, and optional anonymous
  fill-failure reports (off by default; see the privacy policy).

## Unreleased

Four bugs reported from a real application, all with a reproduction in
`tools/tests/` (see notes/SHARED_TASK_NOTES.md, F12–F15).

### Fixed

- **Work experience From and To dates land in the right boxes.** The end date was
  being written into the **From** field, and the start date was never written at
  all. Only visible with "I currently work here" unchecked, because that is the
  only time Workday shows the To field. The extension was locating a date field
  by walking forward from the first text on the page containing "to" — which on
  a Workday page is the "Back to Job Posting" link, and the first date box after
  it is From. Dates are now found by their own label and written inside that
  field's own container.
- **A month and year no longer overwrite each other.** Where a form uses a single
  `MM/YYYY` box, the month was written first and then replaced by the year.
- **"I currently work here" is ticked before the dates are filled**, not after, so
  an end date is never written into a field that is about to be hidden.
- **"Are you legally authorized to work…" is no longer answered No on its own.**
  When a form asks about authorization and sponsorship in one sentence — "legally
  authorized to work in the United States without requiring sponsorship" — the
  sponsorship rule was overwriting the authorization answer with its default No.
  A question that asks both is now answered once, and it answers Yes only if you
  are authorized *and* do not need sponsorship.
- **Yes/No questions no longer pick "Not applicable" for a No.**
- **"I currently work here" now matches your profile.** It could get ticked on
  the form when it was unticked in the panel — and once ticked, nothing ever
  cleared it, so the end date stayed unreachable and the entry claimed a job you
  had left. The extension now sets that box to match your profile in both
  directions, and the terms-and-conditions step can no longer tick a box just
  because a "terms" label happens to sit next to it.
- The same authorization/sponsorship ordering bug is fixed for Greenhouse.

### New

- **Workday fixes without a store release (adapter packs).** The Workday
  automation ids, section headings and label aliases the autofill relies on now
  live in a data-only pack (`adapters/workday-pack.js`). The extension checks
  for a newer, Ed25519-signed copy every 6 hours and uses it only if the
  signature verifies; otherwise it keeps the bundled one. The fill report shows
  the pack version in use.
- **Website / Portfolio URL is its own profile field.** It used to share the
  LinkedIn field, so a form asking for a website was given your LinkedIn URL and
  your actual site was never filled in. Both are now sent, and on Workday's
  Websites section a second row is added for the second link. If you leave the
  website blank, a lone "Website" field still gets your LinkedIn URL, as before.

## 1.3 — 2026-08-17

The dropdown release. Country, State, Degree, School and Field of Study are the
fields that failed most often, and all of them shared one cause: the extension
was reading options from the wrong dropdown.

### Fixed

- **Country and State now select reliably.** Workday leaves an old dropdown open
  behind the new one, and the extension was reading whichever list was longest —
  which meant every dropdown after Country was matched against Country's 250
  countries. It now reads the list belonging to the field it is filling.
- **Degree matches whichever wording a form uses.** A stored "Bachelor of
  Science" now matches "Bachelors", "Bachelor's Degree" or "BS" by degree level
  and field of study, instead of looking for the exact phrase.
- **School and Field of Study fill correctly**, and running autofill twice on the
  same page no longer leaves a duplicate entry behind.
- **Dropdowns are found by their accessible label**, not only by visible label
  text, so fields that Workday labels differently are no longer skipped.
- **First and last name land in their own fields** on pages where Workday emits
  the same element id twice.

### New

- **Application Questions pages are answered.** Some employers put the question
  text in a `<legend>` rather than a label — "Are you legally authorized to work
  in the United States?", "Will you now or in the future require sponsorship?"
  Those pages were invisible to the extension before and were left blank.
- **"I am 18 years of age or older" is now its own setting**, in Job Preferences.
  See the upgrade note below.
- **The panel tells you which fields it will leave blank.** On a job page a
  skipped field looks exactly like a filled one, so the panel now names the ones
  it will pass over. Blank is still a perfectly valid choice — nothing is
  required and nothing is marked as an error.
- **Redesigned side panel.**

### Changed

- Placeholder hints no longer read as answers you have already given. Country
  previously showed "United States of America" as a placeholder, which looked
  identical to a saved value; hints are now muted and italic, prefixed `e.g.`,
  and date fields show `MM` / `YYYY` rather than sample dates.

### Upgrade note

**Your saved profile carries over untouched.** Nothing is cleared, reset, or
re-entered, and the update requests no new permissions.

One behaviour does change. Version 1.2 answered "Are you 18 years of age or
older?" with Yes automatically. That question is now tied to the new checkbox in
Job Preferences, which starts **unticked**, so it will be left for you to answer
until you tick it once and save. This is deliberate: the old behaviour asserted
your age on a legal document on your behalf, and the same wording was shared
with the work-authorization keywords, so unticking "Legally Authorized to Work"
could answer *No* to a question about your age.

## Earlier versions

### 2.0
- Optional cloud account (email or Google): profile sync, application tracker, resume versions
- AI features on request (Claude on Amazon Bedrock): resume to profile, Draft answers, match score, answer library
- Web dashboard: application flow by industry / company / role, Insights, application table
- Honest fill report: every field reported as filled, failed or skipped, with the reason
- Workday: nested "How did you hear about us" menus, questions answered from the profile (graduation date, major, GPA, languages), Hispanic or Latino on combined race questions, veteran status
- Never clicks a dropdown menu left open by the previous question

### 1.4
- Batch of Workday autofill fixes

### 1.2
- Added Greenhouse support (optional, privacy-first)
- Enhanced Job Preferences UI
- Master toggle for auto-declining disclosures
- Improved form detection and multi-page support
