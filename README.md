# Samjhauta — Understand before you sign

A worker hears “₹60,000 in six equal monthly instalments” and expects ₹60,000 every month. The draft promises ₹10,000 a month. Samjhauta asks the worker to explain the terms in their own words, compares the answer with the highlighted passage and speaks a clarification.

[Watch the 15-second Tamil demo](submission/Samjhauta.mp4) · [Hackathon submission](submission/Samjhauta.md) · [English test agreement](output/pdf/Sample-Wage-Settlement.pdf)

[One-minute Tamil walkthrough](submission/Samjhauta-Compare.mp4) · [Presenter guide](submission/DEMO.md) · [Revised agreement](output/pdf/Sample-Wage-Settlement-Revised.pdf)

Run `npm run package:demo` to bundle the two videos, both fictional PDFs, the presenter guide and submission text into `output/Samjhauta-demo.zip`.

## Present the app

Choose **Presentation mode** under the home screen’s upload button. Six slides cover the ₹60,000 misunderstanding, the recorded Tamil exchange, a different pair of fictional wage agreements, a multilingual listening exercise, a late-fee question and a handoff to a review. Use the arrow keys or buttons, the full-screen control and Escape. The examples and recordings work locally. The final slide opens an interactive review or comparison.

The **globe** changes the interface in all 11 languages. The separate language selector sets the spoken review. Source quotations, stored answers, user notes and document names remain in their original wording. Some generated titles, lawyer prompts and exported labels are in English. Language packs are generated with Sarvam and need fluent review before use outside the demo.

## Explore a review

Open **Wage settlement** for a fictional example, or upload a redacted agreement.

| Control | Try it |
| --- | --- |
| What if? | Change the count of full payments and the portion of the next one. Ask a hypothetical question by voice or text. In the prepared comparison, try 7 and 8 days late under the revised draft. |
| Red flags | Review wording about releases, timing, fees, blanks and unilateral changes. Check **Not found** for topics missing from the extracted passages. Download the questions. |
| Hands-free | Select **Start conversation** and allow microphone access. Answer, pause for about a second, ask a follow-up, say “explain” or “next”, or speak over the response to interrupt. Say “stop” or choose **Stop session**. Use headphones. |
| Explain | Compare **Very simple**, **Standard**, **Detailed** and **Example**. Open the supporting excerpt. |
| Practice | Generate a hypothetical situation. Record or type an answer and compare it with the source. For verified equal payments, the server calculates the remaining amount separately. |
| Understanding map | See status and practice feedback per clause. **Revisit unclear clauses** prioritizes misunderstandings, followed by unanswered questions. |
| Payments | Confirm the schedule and first due date. Post partial or full receipts, attach a PDF or image, review overdue amounts and export CSV history. **Save review** retains the ledger in this browser. |

The checklist uses English wording and English explanations, so it can miss issues. The simulator computes a delay fee only for a recognized fixed-fee pattern. Manual schedules are user estimates for equal monthly payments, in whole rupees. Short months use the last day if needed. Verify the dates and amounts yourself. These tools provide discussion prompts and do not establish consent, liability or legal validity.

## Try the comparison first

Choose **Explore changes** on the home screen. The prepared example uses the two fictional English PDFs. See four changes, listen to all four explanations, switch languages, search clauses and try **Check yourself**. Missed questions can be repeated. **Unchanged** includes the exclusions paragraph.

| Term | Original | Revised |
| --- | --- | --- |
| Settlement | ₹72,000 over 6 months, ₹12,000 per month | ₹80,000 over 8 months, ₹10,000 per month |
| Due dates | 5 January to 5 June 2027, on the 5th | 10 January to 10 August 2027, on the 10th |
| Receipt | Required after each transfer | Requirement removed |
| Late payment | No fee stated | Employer owes ₹500 once per instalment more than seven calendar days late |

Move the payment slider through month 6 and month 8. The chart compares cumulative scheduled payments by instalment number and excludes fees. When a single equal monthly schedule and an explicit English start and end date range agree, you can download tentative calendar events. Check dates before importing. **Save brief** downloads the full comparison, including lawyer questions.

**Compare → Load both PDFs → Compare files** runs a fresh Sarvam comparison. **Ask both drafts** accepts spoken or typed questions and shows excerpts beside the response. These live features require a key. Source matches and numeric checks cannot guarantee the accuracy of a model’s interpretation.

## Run locally

Use Node.js 22.13 or later, npm and a recent Google Chrome. For local scan masking, install Tesseract with the English and selected document-language data on the server PATH. Searchable PDFs do not need Tesseract. Chrome powers PDF export and the browser tests. The server listens on this computer only.

```sh
npm ci
npm start
```

Open [Samjhauta](http://127.0.0.1:4173/). After a restart, run `npm start` again. It builds the TypeScript and React client and starts Express. Installed dependencies, the built-in samples, their translations and the recorded demo work without internet.

**Without a key**, try **Play Tamil demo**, the five sample agreements, **Compare → Try a sample comparison** and PDF export. The demo replays saved Sarvam results for the [₹60,000 wage draft](public/settlement.png) and a synthetic reply. The prepared comparison includes 44 saved Bulbul clips, four in each language. Other offline speech depends on installed browser voices.

**For live reviews**, copy [`.env.example`](.env.example) to `.env` if needed, set `SARVAM_API_KEY` there and restart the server. Keep the key private. [Server status](http://127.0.0.1:4173/status) reports whether a key is configured. Live requests require internet, account access and available Sarvam credits.

## Try your voice in Tamil

1. Select **Upload agreement**. Choose the [fictional ₹72,000 English PDF](output/pdf/Sample-Wage-Settlement.pdf). Leave the document language as **English**, select **தமிழ்** for voice and explanations, then choose **Analyse agreement**.
2. In the clause list, choose the passage containing ₹72,000. On a narrow screen, switch between **Clauses**, **Draft** and **Voice review**. The page and excerpt show the source text.
3. Select **Listen to question**, then **Record answer**. Allow microphone access, speak for up to 25 seconds and press **Stop**. Read or edit the transcript before selecting **Check answer**. **Type answer** also works.
4. Try “ஆறு மாதங்களுக்கு மாதம் எழுபத்திரண்டாயிரம் ரூபாய் கிடைக்கும்.” That means ₹72,000 every month, or ₹4,32,000 in total. Check the original terms against the two columns and the timeline.
5. Choose **Try again** and say “ஆறு மாதங்களுக்கு மாதம் பன்னிரண்டாயிரம் ரூபாய் கிடைக்கும்.” Six payments of ₹12,000 total ₹72,000. A matching retry after a discrepancy appears as **Clarified**.
6. Choose **Ask a question** and ask “மொத்தத் தொகை என்ன?” to hear the total. **Report** brings together the source excerpts, answers and questions for a lawyer. Download the notes as a PDF.

Use the playback speed control to slow down speech. While recording, say a command by itself.

| Action | Tamil | Hindi | English |
| --- | --- | --- | --- |
| Next clause | அடுத்து | अगला | Next |
| Previous clause | முந்தையது | पिछला | Previous |
| Repeat question | மீண்டும் | दोहराएँ | Repeat |
| Explain | விளக்கு | समझाओ | Explain |

## What you can review

- Try wage settlements, rental agreements, employment contracts, loans and general settlements. Choose Tamil, Hindi, English, Telugu, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi or Odia **before** opening a review. The additional language packs are machine-translated and should be reviewed by fluent speakers before real use. Reports pair the selected explanation language with English.
- **Check my maths** accepts whole rupee amounts in local digits for equal monthly instalments. It runs locally and leaves your review unchanged. **Listen to all** speaks each reviewed document’s explanations with playback speed, bilingual captions and clip downloads.
- **Pin for lawyer** and **Add note** build a discussion list. Under **Report**, save the questions or export a PDF. Unchecking personal details excludes notes, answers and chat from downloads. The original clauses and pins remain. Notes stay out of Sarvam requests.
- Upload a PDF, PNG or JPEG under 8 MB, up to 20 pages and 32,000 characters. The viewer supports zoom and page navigation. Searchable PDFs can show line highlights. Scans show the page and a separate excerpt.
- Check amounts, dates, obligations, releases, penalties and conditions. Use **Compare** to inspect two drafts in the same source language. Compare checks each extracted passage against the other draft’s page text before matching by title or meaning. OCR errors and omitted passages can still affect results.
- **Save review** opts into saving the original, answers, questions and position in this browser's IndexedDB. Wait for **Saved** before closing. Resume or delete from **My reviews**. Avoid saving on a shared device.

## How it works

The React client reads selectable PDF text with PDF.js. Express keeps credentials on the server. The [analysis code](analysis.mjs) retains excerpts only when they match text from the source page after whitespace normalization. For an image, this check uses OCR text, which can contain errors.

| Sarvam model | Role |
| --- | --- |
| Vision | Reads images and low-text PDF pages when local masking is disabled. |
| Sarvam 105B | Extracts clauses, writes plain explanations and questions, compares answers, answers follow-ups from the selected passage and aligns versions. |
| Bulbul v4 Pro and v4 Flash | Speak questions and explanations. Tamil and Hindi use Pro by default. The other nine languages use Flash. |
| Saaras v4 | Transcribes the microphone recording in the selected language. |
| Prism | Independently classifies the answer as consistent, different or unclear. |

For simple English terms such as “₹72,000 in six equal monthly instalments”, the app calculates the monthly payment in code and compares it with the answer. Conditional or uneven schedules may lack a timeline. Disagreement between checks calls for clarification. The counts describe reviewed answers. They do not certify consent or recommend signing. Verify the original document with a lawyer. [NALSA legal assistance](https://nalsa.gov.in/faqs/)

## Privacy and troubleshooting

- **Mask identifiers before analysis** is on by default for uploads and both comparison files. Selectable PDFs are read in the browser. Images and scanned pages use Tesseract on the local server. If local OCR fails, the app stops and does not automatically switch to cloud OCR.
- The app replaces common Aadhaar, PAN, phone, email, IFSC and account-number patterns with placeholders before sending extracted text for analysis. It displays a warning and omits the original file from a review when it finds matches. Masking can miss names, addresses, unusual formatting and OCR errors. Redact sensitive details yourself. With masking off, original scans go to Sarvam Vision.
- Hands-free mode sends detected speech automatically for transcription. Audio itself is not masked. It stops on tab hiding, closing the dialog, manual stop or inactivity. Voice detection is sensitive to noise. The ordinary record button lets you edit the transcript before checking it.
- Payments, attached receipts and notes remain local. Browser storage is shared with others who can use your browser profile. Use fictional data and delete saved reviews on shared devices.

- Use fictional or redacted documents. Live features send relevant document text, scanned pages, answers and audio to Sarvam. The app does not control Sarvam's retention. The local server processes requests in memory. PDF downloads are separate files that remain after you delete a saved review.
- Microphone audio is excluded from saved reviews. If an upload fails, **Retry upload** resends the clip held in the current tab. **Discard recording**, changing clauses or closing the tab releases that copy. Allow microphone access in the browser and operating system. If the embedded browser blocks it, open the same [local address](http://127.0.0.1:4173/) in Chrome.
- A password-protected, blurry or very long document may fail. Try a clear, unlocked excerpt. Always compare numbers with the original.
- If PDF generation fails, install Google Chrome on the server computer or use the report's print fallback.

## Development

| Command | Purpose |
| --- | --- |
| `npm test` | Run Node and Vitest tests for source matching, comparisons, sample translations, review states and recording formats. |
| `npm run test:browser` | Use isolated Chrome and a synthetic microphone to exercise local workflows, storage, mobile layout, export and a dropped upload. |
| `npm run test:extended` | Exercise the presentation, receipt persistence, masked upload payloads and all interface languages at phone width. |
| `npm run test:coach` | Live Tamil explanations, synthetic hands-free answer, practical challenges, understanding map, what-if questions and checklist. |
| `npm run test:features` | Check prepared excerpts against both PDFs, the multilingual audio guide, quiz, timeline, local numeral entry, notes and private exports. |
| `npm run test:features:live` | Also record a synthetic question, verify Tamil answers against the late fee passage, and speak a Telugu lesson. |
| `npm run test:languages` | Send a fictional clip in each language to Saaras and check for a transcript. |
| `npm run record:changes` | Capture the one-minute comparison walkthrough using the prepared Sarvam audio. |
| `npm run test:live` | Use the configured key, fictional PDF and synthetic Tamil reply to check live analysis, speech, correction and follow-up. |
| `npm run test:live -- --tamil-comparison` | Check the [original](output/pdf/Sample-Wage-Settlement.pdf) and [revised](output/pdf/Sample-Wage-Settlement-Revised.pdf) PDFs for four changes and unchanged exclusions in Tamil. |
| `npm run test:live -- --compare` | Run the full live review, Hindi image comparison with OCR and Tamil PDF comparison. |
| `node --env-file=.env scripts/sample.mjs` | Regenerate the saved demo results and audio using Sarvam. |
| `npm run record` | Rebuild the 15-second MP4 from the recorded outputs with Chrome and FFmpeg. |

Live tests and sample regeneration use Sarvam credits. Test screenshots and temporary recordings go to the ignored `.recording/` directory.
