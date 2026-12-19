# Calc AB final drill

Adaptive practice for the Grade 12 AP Calculus AB Semester 1 final. Every question type in the revision booklet is here as a generator, so the numbers change each time you see it.

Open it: https://mbassam2009.github.io/calc-ab-final/

## How it adapts

- Each of the 11 topics has its own mastery score and level (basics, exam level, written questions).
- Three right in a row moves a topic up a level. Two misses moves it back down.
- A question type you miss comes back three questions later with new numbers.
- Topics with low mastery come up more often.
- The mock test is 25 multiple choice questions with no marking until the end.

- The exam formula sheet is built in (yellow button or the F key). Hints and solutions show which lines of the sheet a question uses, and what you need that is not on the sheet.

- Pen layer: on an iPad, Apple Pencil writes anywhere on the page while a finger still scrolls and taps. Blue and red ink, eraser, undo, and a working space under each question. With a mouse, press Pen and switch on "Finger or mouse".

Progress is saved in the browser (localStorage). Nothing is sent anywhere.

## Files

- `questions.js` has the 76 question generators and the formula sheet, each tagged with the booklet question it comes from.
- `app.js` has the adaptive engine and the interface.
- `ink.js` has the pen layer.
- `test.js` generates thousands of questions and checks every answer numerically. Run `npm i katex && node test.js`.
