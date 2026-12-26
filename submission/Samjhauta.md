# Samjhauta — Understand before you sign

## 1. Problem and product

A Tamil-speaking worker reading an English wage settlement could mistake ₹60,000 in total for ₹60,000 every month. Samjhauta asks the worker to explain the payment in their own words, highlights the original clause, explains the difference aloud in Tamil and suggests questions for a lawyer. It leaves the decision with the worker and their adviser.

## 2. Sarvam models

Sarvam Vision, Saaras v4, Bulbul v4 Pro, Sarvam 105B and Sarvam Prism.

## 3. What they do

Vision reads the English draft. Bulbul asks the question and speaks the clarification in Tamil. Saaras transcribes the reply. 105B extracts amounts and time periods independently from each text. Prism flags a mismatch or an unclear answer.

## 4. How they connect

The Node.js backend sends the draft to Vision and the Tamil audio to Saaras, then passes both texts to 105B and Prism.  
The app checks the figures against the clause, calculates the monthly instalment and sends a Tamil explanation to Bulbul.

## 5. Recording

[Watch the 15-second demo](Samjhauta.mp4). The app replays actual Sarvam results for a fictional draft and a synthetic Tamil reply.
