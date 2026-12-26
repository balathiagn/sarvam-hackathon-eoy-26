# Samjhauta — Understand before you sign

A Tamil-speaking worker reads an English settlement offering ₹60,000 in six equal monthly instalments. They expect ₹60,000 **each month**. The draft says ₹10,000 a month.

Samjhauta asks the worker to explain the payment in their own words. It compares their answer with the draft, highlights the original clause, explains the figures aloud in Tamil and suggests questions for a lawyer.

[Watch the 15-second demo](submission/Samjhauta.mp4) · [Read the hackathon submission](submission/Samjhauta.md)

## Run the demo

From the project root, use Node.js 22.13 or later and npm.

```sh
npm ci
npm start
```

Open [Samjhauta](http://127.0.0.1:4173/) and select **Play Tamil demo**. This replays saved Sarvam results for the [₹60,000 draft](public/settlement.png) and a synthetic Tamil reply. No API key or microphone is needed.

## Test your own voice

1. If you don't already have a `.env` file, copy [`.env.example`](.env.example) to `.env`. Set `SARVAM_API_KEY` there and keep it private.
2. Stop the server with Ctrl+C, run `npm start` again and refresh the page. Live uploads, typed answers and recordings go to Sarvam for processing. Use fictional or redacted documents.
3. Choose **Upload draft** and select the [sample English settlement PDF](output/pdf/Sample-Wage-Settlement.pdf). Confirm that the displayed clause says **₹72,000**. **Play Tamil demo** switches back to the ₹60,000 example.
4. Select **Listen to question**. You'll hear “மாதம் எவ்வளவு கிடைக்கும் என்று நினைக்கிறீர்கள்?” (How much do you expect to receive each month?)
5. Select **Record answer**, allow microphone access, speak in Tamil and select **Stop and check**. Recording stops automatically after 25 seconds. You can also use **Type answer** in Tamil or English.

Try these replies with the ₹72,000 PDF.

| Tamil reply | Expected result |
| --- | --- |
| ஆறு மாதங்களுக்கு மாதம் பன்னிரண்டாயிரம் ரூபாய் கிடைக்கும். | Match. ₹12,000 a month for six months totals ₹72,000. |
| ஆறு மாதங்களுக்கு மாதம் எழுபத்திரண்டாயிரம் ரூபாய் கிடைக்கும். | Mismatch. ₹72,000 a month would total ₹4,32,000. |

## How the check works

| Sarvam model | Role |
| --- | --- |
| Vision | Reads the uploaded English PDF, PNG or JPEG. |
| Bulbul v4 Pro | Speaks the question and explanation in Tamil. |
| Saaras v4 | Transcribes the spoken reply in Tamil. |
| Sarvam 105B | Extracts payment figures from the clause and reply independently. |
| Prism | Classifies the reply as consistent, different or unclear. |

The [review logic](review.mjs) checks the extracted wording against the document text and calculates the instalment in code. If the amount is ambiguous or Prism disagrees with the arithmetic, the app asks for clarification.

The prototype checks **one payment schedule with equal monthly instalments**. It does not evaluate every clause, certify consent or recommend signing. Review the original agreement with a legal adviser.

## Troubleshooting

- **Live controls disabled** — Check that the server loaded `SARVAM_API_KEY`. [Server status](http://127.0.0.1:4173/status) reports whether a key is present without validating it.
- **Draft rejected** — Keep the upload under 8 MB. Use one English clause such as “The Employer shall pay ₹72,000 in six equal monthly instalments.” The total must divide into whole rupees.
- **Microphone unavailable** — Allow microphone access for the local site and check the browser's microphone permission in your system settings.
- **Recording fails after stopping** — Check the transcript or error message. The [Sarvam client](sarvam.mjs) strips codec parameters such as `codecs=opus` from the audio type before upload. Restart the server after updating this code. If typing the same answer works, check the microphone input and retry in Chrome.

## Development

| Command | Purpose |
| --- | --- |
| `npm test` | Run local tests for payment comparisons and recording uploads without calling Sarvam. |
| `node --env-file=.env scripts/sample.mjs` | Call Sarvam with the bundled image and synthetic reply, then replace the saved sample results and audio. |
| `npm run record` | Recreate the 15-second MP4 from the saved demo using installed Google Chrome, Playwright and FFmpeg. |
