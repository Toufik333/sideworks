# SD Card & Folder File Extractor

A lightweight, multithreaded Windows desktop application built with Python and `tkinter`. It scans a source directory (such as a 32GB Android SD card or a cluttered `Downloads` folder) and extracts all files into neatly organized category folders (`Images`, `Videos`, `Audio`, `Documents`, `Archives`, `Apps_&_Execs`) at your chosen destination.

---

## Key Features

* **Separate Source & Destination:** Keep your original SD card or folder structure untouched by copying extracted files to a clean destination folder on your PC.
* **Android & SD Card Optimized:** Automatically skips system cache directories (`Android`, `.thumbnails`, `LOST.DIR`, `$RECYCLE.BIN`, and hidden `.` folders) that normally freeze file scanners.
* **Smart Icon Filtering:** Ignores tiny cached app icons and thumbnails (`< 15 KB`) when the Android junk filter is enabled, ensuring only real photos land in your `Images` folder.
* **Non-Blocking GUI & Live Progress:** Uses background multithreading (`threading`) with an animated scan phase, a determinate progress bar, live file counters, and file size indicators (`[450.2 MB]`) so the window never freezes on large video files.
* **Zero Overwrites:** Automatically renames duplicate filenames (e.g., `IMG_001_1.jpg`, `IMG_001_2.jpg`) if multiple subfolders contain files with identical names.
* **Cross-Drive Safe:** Safely handles copying between external drives (e.g., `E:\` to `C:\`) while preventing infinite recursion if the destination folder is placed inside the source folder.

---

## Supported File Categories

| Category | Extensions |
| :--- | :--- |
| **Images** | `.jpg`, `.jpeg`, `.png`, `.gif`, `.bmp`, `.webp`, `.heic` |
| **Videos** | `.mp4`, `.mkv`, `.flv`, `.avi`, `.mov`, `.wmv`, `.webm`, `.3gp` |
| **Audio** | `.mp3`, `.wav`, `.aac`, `.flac`, `.ogg`, `.m4a`, `.opus` |
| **Documents** | `.pdf`, `.doc`, `.docx`, `.txt`, `.xlsx`, `.xls`, `.ppt`, `.pptx`, `.csv`, `.epub` |
| **Archives** | `.zip`, `.rar`, `.7z`, `.tar`, `.gz`, `.iso` |
| **Apps & Execs** | `.apk`, `.exe`, `.msi`, `.bat` |

---

## Getting Started

### Prerequisites
* **Windows OS** (Windows 10 or 11 recommended)
* **Python 3.x** installed (comes with `tkinter` built-in; no external `pip` packages are required to run the script).

### Running the App
1. Save the application script as `organizer.pyw` (using the `.pyw` extension launches the GUI directly without opening a black command prompt window).
2. Double-click `organizer.pyw` to open the application.

### How to Use
1. **Select Source:** Click **Browse** under step 1 and select your SD card drive (e.g., `E:\`) or source folder.
2. **Select Destination:** Click **Browse** under step 2 and choose where the organized folders should be created on your PC.
3. **Configure Filters:**
   * **Include all subfolders:** Extracts files buried deep inside nested directories.
   * **Skip Android system/cache folders & thumbnails:** Leaves behind tens of thousands of useless app cache files so scanning finishes in seconds. *(Note: If you want to extract WhatsApp media located inside `Android/media/com.whatsapp`, either uncheck this box or select `Android/media` directly as your Source folder).*
   * **Ignore unknown 'Other' files:** Only extracts recognized media, documents, and archives.
4. **Choose Action:** Select **Copy files (Safe)** to keep originals on your SD card, or **Move files** to transfer and delete them from the source.
5. Click **Start Extraction** and monitor the progress bar.

---

## Building a Standalone `.exe` (Optional)

You can bundle this script into a standalone Windows executable (`.exe`) that runs on any PC without Python installed:

1. Open Command Prompt and install **PyInstaller**:
   ```bash
   pip install pyinstaller
   ```
2. Navigate to the folder containing `organizer.pyw` and run:
   ```bash
   pyinstaller --onefile --windowed --name "SD_File_Extractor" organizer.pyw
   ```
3. Your standalone `SD_File_Extractor.exe` will be inside the newly created `dist` folder.

---

## Troubleshooting

* **Progress bar pauses for several seconds on a single file:**
  SD cards typically read at $15\text{--}25\text{ MB/s}$. When copying a large $500\text{ MB}$ or $1\text{ GB}$ video file, look at the `[Size MB]` indicator in the status text—the app is actively transferring the video and will advance as soon as Windows finishes writing the file.
* **Missing WhatsApp Photos/Videos:**
  Newer versions of Android store WhatsApp media inside `Android/media/com.whatsapp/`. Because the `Android` folder is skipped by default to avoid `Android/data` cache lag, point your **Source Folder** directly to `SD_Card\Android\media` to extract WhatsApp files quickly.