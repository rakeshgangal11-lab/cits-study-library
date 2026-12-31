CITS STUDY PORTAL - DIRECT GOOGLE DRIVE PDF VERSION
===================================================

PDF OPENING
-----------
- Clicking View PDF opens the original Google Drive file directly in a new browser tab.
- PDFs are not embedded or previewed inside the website.
- The portal stays open in its existing tab.
- PDF zoom, page navigation, printing and download controls are provided by Google Drive / the browser.
- Students must have Viewer access to each PDF. For public access, use Google Drive sharing settings such as Anyone with the link - Viewer, if appropriate.

PORTAL FEATURES
---------------
- Automatically discovers subject folders beneath the configured Google Drive main folder.
- Recursively lists nested folders and PDF files in their correct folder hierarchy.
- Folder and file names are alphabetically sorted (natural number order).
- Recently uploaded files are shown newest first on the homepage.
- Search covers subjects, folders and file names.
- Bookmarks are saved locally in each student's browser.
- Light theme is the default; students can switch to dark mode.
- The animated studying-student loader appears while the portal connects to Google Drive.
- Install App support is included for compatible browsers. On iPhone/iPad, use Safari > Share > Add to Home Screen.
- Browser Back navigation returns between homepage, subject and search views.
- Creator credit and the homepage-only Hindi guide are retained.


VISUAL THEME UPDATE
-------------------
- Updated to a soft blue-grey page background with a purple-to-blue study banner.
- Subject cards are now full-width white rounded cards with pale-blue book icons and green Open buttons, matching the supplied mobile reference.
- PDF files, folders, bookmarks, filters and disclosure panels use the same rounded card and icon style.
- The default light theme is retained; the optional dark theme is also restyled to match the new visual language.
- Updated the installed-app icons to use the new CITS book artwork.

PUBLISH THE WEBSITE UPDATE
--------------------------
1. Extract this ZIP.
2. Upload and replace the website files in the existing GitHub Pages repository. Include index.html, script.js, style.css, service-worker.js, manifest.webmanifest and the complete assets folder.
3. Commit the changes to the branch used by GitHub Pages.
4. Open the website and refresh. On mobile, close and reopen the site or refresh after the new deployment is published.

NO GOOGLE APPS SCRIPT REDEPLOYMENT REQUIRED
-------------------------------------------
This update changes only the website front end. Keep using the existing Apps Script /exec endpoint already configured in script.js. Code.gs and the Drive API do not need to be changed or redeployed.

GOOGLE DRIVE API AND ACCESS
---------------------------
- The existing Apps Script endpoint reads the configured main folder and its nested folders.
- The script is read-only: it does not create, edit, move or delete Drive files.
- The website uses each file's Google Drive view URL. Ensure the intended students have permission to view the file.
- The website displays folder names and PDF metadata returned by the public endpoint. Keep only student-shareable material in the configured main folder.
