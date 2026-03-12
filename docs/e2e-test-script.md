# End-to-End Test Script — Moodle Layer

Manual test script covering the full user flow. Execute each section in order.

---

## Prerequisites

- App running locally (`npm run dev`)
- Supabase project running with schema applied (`docs/schema.sql`)
- Valid `GOOGLE_CLOUD_API_KEY` configured in `.env.local`
- A publicly accessible PDF URL for testing

---

## 1. Sign Up

1. Navigate to `/auth`.
2. Click **"Sign up"** toggle if not already shown.
3. Fill in:
   - Email: a valid test email
   - Password: at least 6 characters
   - Display Name: any name
   - Preferred Language: select a non-English language (e.g. Spanish)
4. Click **Sign Up**.
5. **Expected**: Redirect to `/dashboard`. Header shows **Sign Out** button.

## 2. Sign Out / Sign In

1. Click **Sign Out** in the header.
2. **Expected**: Redirect to landing page (`/`).
3. Navigate to `/auth`, switch to **Sign In** mode.
4. Enter the credentials from Step 1.
5. Click **Sign In**.
6. **Expected**: Redirect to `/dashboard`.

## 3. Create a Course

1. On the dashboard, click **Create Course**.
2. Enter a course name (e.g. "Test Course 101").
3. Submit the form.
4. **Expected**: A success message appears showing a 6-character join code. The new course card appears in the grid.
5. Copy the join code for the next step.

## 4. Join a Course (second user)

1. Open an incognito/private window. Sign up as a second user at `/auth`.
2. On the dashboard, click **Join Course**.
3. Paste the join code from Step 3.
4. Submit the form.
5. **Expected**: Success message. The course card appears in the second user's dashboard.

## 5. Add a Document

1. (As the first user) Click the course card to open `/course/[courseId]`.
2. Click **Add Document**.
3. Enter a title (e.g. "Lecture 1") and a publicly accessible PDF URL.
4. Submit the form.
5. **Expected**: Document appears in the list below.

## 6. View a Document (PDF Viewer)

1. Click the document link.
2. **Expected**: Page loads with a split layout — PDF on the left (or top on mobile), side panel on the right (or bottom on mobile).
3. Verify the PDF renders. Use **Previous / Next** buttons to navigate pages.
4. **Expected**: Page indicator updates (e.g. "Page 2 of 10"). Side panel refreshes for each page.

## 7. Responsive Layout

1. Resize the browser window to < 768px width (or use DevTools mobile view).
2. **Expected**: PDF and side panel stack vertically — PDF on top, side panel below.
3. Resize back to desktop width.
4. **Expected**: Side-by-side layout restores.

## 8. Add a Text Explanation

1. In the side panel, ensure **Text** mode is selected.
2. Type an explanation in the textarea (e.g. "This slide covers the basics of calculus.").
3. Click **Submit**.
4. **Expected**: The explanation appears as an `ExplanationCard` with your display name and language badge.

## 9. Translate an Explanation

1. On the ExplanationCard just created, click the **Translate** button.
2. **Expected**: Translated text appears below the original, in the current user's preferred language.
3. Click **Translate** again.
4. **Expected**: Translation toggles off. Clicking again should use the cached translation (no extra API call).

## 10. Record an Audio Explanation

1. Switch to **Audio** mode in the side panel.
2. Click **Start Recording**. Speak for a few seconds.
3. Click **Stop Recording**.
4. **Expected**: A playback control appears to preview the recording.
5. Click **Submit**.
6. **Expected**: The explanation card appears with an audio player and the transcribed text.

## 11. Voice-to-Voice Translation

1. On an explanation card that has audio and is in a different language than your preferred language, click the **Play Voice Translation** button.
2. **Expected**: Audio plays in your preferred language (synthesized via TTS).
3. Click the button again while playing.
4. **Expected**: Audio stops.

## 12. Change Preferred Language

1. In the document viewer toolbar, use the **Language Selector** dropdown.
2. Change to a different language (e.g. French).
3. **Expected**: The selector updates. Subsequent translate/voice actions use the new language.

## 13. Loading States

1. Reload the dashboard page.
2. **Expected**: Skeleton cards (animated gray placeholders) appear briefly while courses load.
3. Navigate to the course page.
4. **Expected**: Skeleton list items appear while documents load.
5. Navigate to a document.
6. **Expected**: A spinner with "Loading document..." text appears, then the PDF spinner shows while the PDF loads.

## 14. Error Handling

1. Navigate to a document with an invalid PDF URL.
2. **Expected**: An error message appears in the PDF viewer area: "Failed to load PDF..."
3. Disconnect from the internet, then reload the dashboard.
4. **Expected**: An error message with a **Retry** button appears instead of courses.
5. Reconnect and click **Retry**.
6. **Expected**: Courses load normally.

## 15. Auth Guard

1. Sign out and try to navigate directly to `/dashboard`.
2. **Expected**: Redirect to `/auth`.
3. Sign in and try to navigate to `/auth`.
4. **Expected**: Redirect to `/dashboard`.

---

## Result Log

| Test | Pass/Fail | Notes |
|------|-----------|-------|
| 1. Sign Up | | |
| 2. Sign Out / Sign In | | |
| 3. Create a Course | | |
| 4. Join a Course | | |
| 5. Add a Document | | |
| 6. View a Document | | |
| 7. Responsive Layout | | |
| 8. Add Text Explanation | | |
| 9. Translate Explanation | | |
| 10. Record Audio | | |
| 11. Voice-to-Voice | | |
| 12. Change Language | | |
| 13. Loading States | | |
| 14. Error Handling | | |
| 15. Auth Guard | | |
