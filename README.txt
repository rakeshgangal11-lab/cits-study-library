CITS STUDY PORTAL - DYNAMIC GOOGLE DRIVE VERSION

WHAT THIS VERSION DOES
- Discovers every immediate subfolder inside your main CITS STUDY MATERIAL Drive folder as a subject card.
- Recursively discovers all nested folders beneath each subject.
- Lists PDF files in their correct folder hierarchy.
- Keeps the mobile-friendly portal, in-page Google Drive PDF preview, and Rakesh Gangal header credit.
- New folders and PDFs appear after students refresh the website. The portal does not require a GitHub update for ordinary Drive folder/file additions.

IMPORTANT: UPDATE GOOGLE APPS SCRIPT FIRST
1. Open your existing CITS Study Portal API Apps Script project.
2. Replace all Code.gs content with the Code.gs file included in this ZIP.
3. Save the project.
4. Select Deploy > Manage deployments.
5. Edit the existing Web App deployment (pencil icon).
6. For Version, choose New version. Keep Execute as: Me and Who has access: Anyone.
7. Click Deploy. Keep using the same /exec URL already configured in script.js.
8. Test the /exec URL. It should return success:true and include subjects, folders, and files arrays.

THEN UPDATE THE WEBSITE
1. Upload index.html, style.css, script.js, and the assets folder to your GitHub Pages repository, replacing the old versions.
2. Commit the changes and wait for GitHub Pages to publish.

HOW AUTOMATIC DISCOVERY WORKS
- Every immediate child folder inside the main Drive folder becomes a subject card.
- Every folder below that subject is displayed as a nested folder.
- PDF files are shown inside their actual folder.
- Refresh the website to fetch the current Drive structure. No scheduled polling is configured.

DRIVE ACCESS / PRIVACY
- The Apps Script executes as the owner and can read the configured main folder and its descendants. Keep only student-shareable material in that main folder.
- The website exposes folder names and PDF metadata to anyone who can access the public endpoint.
- For students to open previews, the relevant PDFs must be shared with them (for example, Anyone with the link - Viewer, if public access is intended).
- The script is read-only: it does not edit or delete Drive files.

LATEST WEBSITE FEATURES
- Recently uploaded section appears near the top of the home page (latest six PDFs by Drive modified date).
- Chapter-wise browser groups and filters files using the last folder name / detected chapter name.
- Dark mode toggle is in the header. The selected theme is remembered in the same browser.
- The large welcome banner has been moved below the study sections near the bottom of the page.
- Existing dynamic Drive discovery, nested folders, PDF preview, search, and creator credit remain.


THEME UPDATE - CYBER BLACK
Default theme: Cyber Black (deep black/charcoal with bright cyan #00F5D4).
Students can switch between dark and light mode using the header toggle. Their choice is saved in their browser. Smooth animations respect the device reduced-motion accessibility setting.


THEME UPDATE
- Default appearance: Minimal White & Navy (light mode).
- Use the header theme button to switch between light and dark navy modes.
- Your selected theme is remembered in this browser.
- Existing search, Google Drive listing, bookmarks, nested folders, homepage-only Hindi guide, and PDF viewer are retained.


DEFAULT THEME AND ALPHABETICAL ORGANIZATION
- First-time visitors see Light mode (Minimal White & Navy) by default.
- A visitor can switch to Dark mode; the selected preference is remembered in that browser.
- Subjects, folders, PDFs within each folder, bookmarks, and search results are arranged alphabetically (A-Z). Numeric names use natural order (for example, File 2 before File 10).
- Recently Uploaded remains ordered by upload/modification date, newest first.


PART E: STUDYING-STUDENT LOADING ANIMATION
-------------------------------------------
- A cute animated student reading at a desk appears while the portal connects to Google Drive.
- The same animation appears while a PDF preview is opening, then disappears when the preview loads.
- The illustration and motion are built into HTML/CSS; no external image or animation library is required.
- The animation respects the device's reduced-motion accessibility setting.

PART F: INSTALL AS A WEB APP (PWA)
----------------------------------
- The header includes an Install App option.
- On supported Android/Chrome/Edge browsers, the button opens the native install prompt.
- On iPhone/iPad, use Safari > Share > Add to Home Screen. The Install App button displays these steps when the browser has no native prompt.
- GitHub Pages serves the site over HTTPS, which is required for PWA installation and service workers.
- The manifest, app icons, and service worker are included in this package. The service worker caches the website shell for faster repeat loading; live Google Drive files still require an internet connection.

PART G: MOBILE BACK BUTTON AND FULL-SCREEN PDF
----------------------------------------------
- Portal navigation is added to browser history. The phone/browser Back button returns from a PDF to its previous subject/search screen, and from a subject to the home page.
- In full-screen PDF mode, the toolbar is a compact overlay. On desktop it appears on hover or keyboard focus and contains only Back and Close (exit full screen) controls.
- Touch devices have a compact translucent control strip because phones/tablets do not have a hover pointer.

PART H: TEXT VISIBILITY
-----------------------
- Text weights and contrast have been increased for headings, file names, folder names, and supporting text.

WEBSITE UPDATE ONLY
-------------------
For these front-end/PWA changes, upload the complete contents of this ZIP to the GitHub Pages repository and commit. No Google Apps Script redeployment is needed because Code.gs and the Drive API endpoint have not changed.


PART I: LOADING ANIMATION AND FULL-SCREEN BACK CONTROL
----------------------------------------------------
- The animated studying-student screen appears while the portal initially connects to Google Drive.
- It also appears while a PDF preview is opening or being restored through browser Back/Forward navigation.
- The loader closes when the relevant load completes, or after a safety timeout if the remote preview does not respond.
- The PDF Back button is hidden during normal (non-full-screen) preview and appears only in full-screen mode.
- In full-screen mode, the Back and Close controls remain available through hover, keyboard focus, or touch.
