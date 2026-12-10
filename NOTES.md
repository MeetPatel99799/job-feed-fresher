What broke: normalize_city was case-sensitive; min_years chose the last range number; dedupe compared exact text.
What I changed: Fixed all three bugs. The feed went from 325 posts to 231 after dedupe, then 164 fresher jobs.
Track and what I built: Frontend track: mobile-first index.html, styles.css, and app.js with city filtering and title/company search; app.js fetches data/jobs.json and cleans it to the same 164 jobs as Python.
What I threw away: I replaced the later all-in-one page draft with separate HTML, CSS, and JavaScript files. The original starter project had no frontend files.
Limits: Cleaning is duplicated in Python and JavaScript; fetch requires a web server; there is no pagination; Python dedupes before fresher filtering, so an older-experience duplicate can cause a fresher post to be dropped.
AI use: I used Claude and Copilot to help; I ran the tests and checked the page myself.
