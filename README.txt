CITS STUDY MATERIAL PORTAL
==========================

FILES
-----
index.html  - Website structure
style.css   - Website design and mobile layout
script.js   - Subjects, study materials, search and Google Drive links

PART A: ADD YOUR GOOGLE DRIVE FILES
-----------------------------------
1. Upload a PDF to the correct Google Drive subject folder.
2. Right-click the PDF and choose Share.
3. Under General access, choose "Anyone with the link".
4. Set permission to "Viewer".
5. Copy the link.

PART B: ADD THE FILE TO THE WEBSITE
-----------------------------------
1. Open script.js in VS Code or Notepad.
2. Find the correct subject in the subjects array.
3. Add a material object inside that subject's materials list.

Example:

{
  title: "Introduction to PHP",
  chapter: "Chapter 01",
  type: "Information Sheet",
  url: "https://drive.google.com/file/d/FILE_ID/view?usp=sharing"
}

Allowed type values:
- Information Sheet
- Job Sheet
- Operation Sheet
- Notes
- Other

4. Save script.js.
5. Refresh the website to test it.

IMPORTANT:
- Replace the example title and URL with your actual file details.
- Do not paste a made-up URL. Use the real share link from Google Drive.
- Add materials only inside the correct subject.
- A blank URL displays "Coming soon".

PART C: TEST ON YOUR COMPUTER
-----------------------------
1. Keep all four files in the same folder.
2. Double-click index.html.
3. It should open in Chrome, Edge or Firefox.
4. Test each subject, search and file link.

PART D: PUBLISH FREE WITH GITHUB PAGES
--------------------------------------
1. Create/sign in to a GitHub account at https://github.com/
2. Create a new PUBLIC repository named cits-study-portal.
3. Upload index.html, style.css, script.js and README.txt to the repository root.
4. Open the repository Settings.
5. Select Pages from the left menu.
6. Under Build and deployment, select "Deploy from a branch".
7. Choose branch "main" and folder "/ (root)", then Save.
8. Wait for GitHub Pages to publish. Your website address will look like:
   https://YOUR-GITHUB-USERNAME.github.io/cits-study-portal/

SECURITY AND PERMISSIONS
------------------------
- The website is a public student-facing catalogue. Do not put private files or personal information in it.
- Anyone who has access to a shared Drive file link may be able to open it.
- Set each shared file to Viewer, not Editor.
- A static website has no private admin login. You update the catalogue by editing script.js.
- Do not put Google passwords, API keys, or private credentials in these files.
- Drive Viewer access prevents editing the original file, but cannot prevent screenshots or photographs.


MAIN GOOGLE DRIVE FOLDER
------------------------
The home page includes an "Open Drive" shortcut to your main CITS_STUDY_MATERIAL folder:
https://drive.google.com/drive/folders/1qJBsky4U1AgVtTb3lX9u-hj7nARndTnI?usp=sharing

This is a shortcut to the main folder. The first version does not automatically read folder
contents; add individual PDF share links in script.js to show them in the portal.


SUBJECT GOOGLE DRIVE FOLDERS CONNECTED
--------------------------------------
Trade Methodology:
https://drive.google.com/drive/folders/1GktjbjbUsibobcVzlmequrkg7acZgK-2?usp=drive_link

Soft Skill:
https://drive.google.com/drive/folders/19Vy6OM09ZmQ1CqGYZ5o9x5QYUnE_LzL8?usp=drive_link

Trade Theory:
https://drive.google.com/drive/folders/12adpQIah95S8pKSipkZGDq28LS7o6X1X?usp=drive_link

Trade Practical:
https://drive.google.com/drive/folders/1zEyzraNeEJiNIF_CjRpuTIUNBAa_BaY4?usp=drive_link

Each subject page displays a button to open its matching Google Drive folder.
This first version does not automatically read Drive folder contents. Individual
material entries must be added in script.js unless a Drive API integration is implemented.


PART E: AUTOMATIC GOOGLE DRIVE PDF LISTING
------------------------------------------
The website is now connected to your Google Apps Script Web App. It requests the
PDF list automatically when the page loads. Upload a PDF into one of the four
configured subject folders (or a subfolder) and refresh the website to see it.
You no longer need to add each PDF manually in script.js.

IMPORTANT CHECKS
- The Apps Script deployment must be a Web app, execute as Me, access Anyone.
- If you change Apps Script code, create a new deployment version using Deploy >
  Manage deployments > Edit > New version > Deploy.
- For students to open a PDF, that PDF must be shared with the intended viewers.
- The public endpoint exposes PDF names, folder paths and links from the four
  configured folders. Do not store private files in those folders.
- If the list does not load, open the Web App URL in a browser and check for
  {"success":true,"files":[...]}. The site uses JSONP for browser compatibility.
