# Folder Batch Splitter (`Part 1`, `Part 2`...)

A lightweight, multithreaded Windows desktop utility built with Python and `tkinter`. When pointed at a folder containing more than $10$ files (or any custom threshold you set), it automatically groups and moves the files into sequential subfolders: `Part 1`, `Part 2`, `Part 3`, etc., with $10$ files per folder.

---

## Key Features

* **Strict Threshold Trigger:** Only splits folders that strictly exceed your chosen batch limit (e.g., if set to $10$, folders with $\le 10$ files are left completely untouched; a folder with $23$ files is split into `Part 1` [$10$], `Part 2` [$10$], and `Part 3` [$3$]).
* **Natural Sorting Order:** Uses human-friendly natural sorting (`file_1.jpg`, `file_2.jpg` ... `file_9.jpg`, `file_10.jpg`) instead of standard ASCII sorting so numbered sequences stay together in the right `Part` folders.
* **Safe Re-Runs:** Detects existing `Part X` folders if you add new files later—filling up any partially full `Part` folder first before creating the next number, and never splitting inside existing `Part` folders.
* **Subfolder Batch Mode:** Optional checkbox to scan all subfolders at once. Pairs seamlessly with the **SD Card & Folder File Extractor** to automatically divide extracted `Images`, `Videos`, and `Documents` folders into $10$-file batches.
* **Non-Blocking GUI:** Runs on a background thread (`threading`) with a live progress bar so the window never freezes.

---

## Getting Started

### Prerequisites
* **Windows OS** (Windows 10 or 11 recommended)
* **Python 3.x** (uses standard library modules `os`, `re`, `shutil`, `threading`, and `tkinter`—no extra `pip` packages needed).

### Running the App
1. Save the Python code as `batch_splitter.pyw` (the `.pyw` extension hides the command prompt console window).
2. Double-click `batch_splitter.pyw` to launch the interface.

### How to Use
1. **Select Folder:** Click **Browse** and choose the target directory you want to split.
2. **Set Batch Size:** Keep the default value of `10` (or adjust the spinbox to any custom number).
3. **Subfolder Option (Optional):** Check **"Also check and split all subfolders inside this folder"** if you want to split multiple category folders (such as `Images` and `Videos`) in one click.
4. Click **Split into Parts**.

---

## Building a Standalone `.exe` (Optional)

To compile the tool into a standalone Windows executable (`.exe`) that runs without Python installed:

1. Open Command Prompt and install **PyInstaller**:
   ```bash
   pip install pyinstaller
   ```
2. Navigate to the directory where `batch_splitter.pyw` is saved and run:
   ```bash
   pyinstaller --onefile --windowed --name "Folder_Batch_Splitter" batch_splitter.pyw
   ```
3. Your standalone `Folder_Batch_Splitter.exe` will appear inside the `dist` folder.

---

## Example Folder Structure

Before running (Folder with $23$ photos):
```text
My_Photos/
├── IMG_1.jpg
├── IMG_2.jpg
...
└── IMG_23.jpg
```

After running with a limit of $10$:
```text
My_Photos/
├── Part 1/   (Contains IMG_1.jpg to IMG_10.jpg)
├── Part 2/   (Contains IMG_11.jpg to IMG_20.jpg)
└── Part 3/   (Contains IMG_21.jpg to IMG_23.jpg)
```