/**
 * CITS Study Portal - Dynamic Google Drive API
 * Reads only folders and PDF metadata beneath the configured main folder.
 * It does not create, edit, move, or delete Drive content.
 */
const MAIN_FOLDER_ID = "1qJBsky4U1AgVtTb3lX9u-hj7nARndTnI";

function doGet(e) {
  try {
    const mainFolder = DriveApp.getFolderById(MAIN_FOLDER_ID);
    const subjects = [];
    const folders = [];
    const files = [];
    const subjectFolders = mainFolder.getFolders();

    while (subjectFolders.hasNext()) {
      const subjectFolder = subjectFolders.next();
      const subjectId = subjectFolder.getId();
      subjects.push({
        id: subjectId,
        name: subjectFolder.getName(),
        driveFolderUrl: subjectFolder.getUrl()
      });
      readFolderTree_(subjectFolder, subjectId, subjectFolder.getName(), "", folders, files);
    }

    subjects.sort((a, b) => a.name.localeCompare(b.name));
    folders.sort((a, b) => a.folderPath.localeCompare(b.folderPath));
    files.sort((a, b) => a.name.localeCompare(b.name));

    const result = {
      success: true,
      totalSubjects: subjects.length,
      totalFolders: folders.length,
      totalFiles: files.length,
      subjects: subjects,
      folders: folders,
      files: files
    };

    const json = JSON.stringify(result);
    const callback = e && e.parameter ? (e.parameter.callback || "") : "";
    if (callback) {
      if (!/^[a-zA-Z_$][0-9a-zA-Z_$]*$/.test(callback)) {
        throw new Error("Invalid callback name.");
      }
      return ContentService.createTextOutput(callback + "(" + json + ");")
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }
    return ContentService.createTextOutput(json)
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    const failure = { success: false, error: String(error && error.message ? error.message : error) };
    return ContentService.createTextOutput(JSON.stringify(failure))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function readFolderTree_(folder, subjectId, subjectName, parentPath, folders, files) {
  const folderName = folder.getName();
  const folderPath = parentPath ? parentPath + " / " + folderName : folderName;

  folders.push({
    id: folder.getId(),
    name: folderName,
    subjectId: subjectId,
    subjectName: subjectName,
    folderPath: folderPath
  });

  const fileIterator = folder.getFiles();
  while (fileIterator.hasNext()) {
    const file = fileIterator.next();
    if (file.getMimeType() !== MimeType.PDF) continue;
    const fileId = file.getId();
    const fileName = file.getName();
    files.push({
      id: fileId,
      name: fileName,
      subjectId: subjectId,
      subjectName: subjectName,
      folderPath: folderPath,
      materialType: detectMaterialType_(fileName),
      mimeType: file.getMimeType(),
      modifiedTime: file.getLastUpdated().toISOString(),
      viewUrl: file.getUrl(),
      previewUrl: "https://drive.google.com/file/d/" + fileId + "/preview"
    });
  }

  const childFolders = folder.getFolders();
  while (childFolders.hasNext()) {
    readFolderTree_(childFolders.next(), subjectId, subjectName, folderPath, folders, files);
  }
}

function detectMaterialType_(fileName) {
  const name = String(fileName).toLowerCase();
  if (name.includes("information sheet")) return "Information Sheet";
  if (name.includes("operation sheet")) return "Operation Sheet";
  if (name.includes("job sheet")) return "Job Sheet";
  return "Other";
}
