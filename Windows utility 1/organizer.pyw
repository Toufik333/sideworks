import os
import shutil
import threading
import tkinter as tk
from tkinter import filedialog, messagebox, ttk

FILE_CATEGORIES = {
    "Images": [".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp", ".heic"],
    "Videos": [".mp4", ".mkv", ".flv", ".avi", ".mov", ".wmv", ".webm", ".3gp"],
    "Audio": [".mp3", ".wav", ".aac", ".flac", ".ogg", ".m4a", ".opus"],
    "Documents": [".pdf", ".doc", ".docx", ".txt", ".xlsx", ".xls", ".ppt", ".pptx", ".csv", ".epub"],
    "Archives": [".zip", ".rar", ".7z", ".tar", ".gz", ".iso"],
    "Apps_&_Execs": [".apk", ".exe", ".msi", ".bat"]
}

# System/cache folders on Android SD cards that cause infinite slowdowns
JUNK_FOLDERS = {
    "android", ".thumbnails", ".trash", ".trashes", 
    "lost.dir", "system volume information", "$recycle.bin", "cache"
}

def is_subpath(child, parent):
    """Safely checks if child is inside parent without crashing across C: and E: drives."""
    try:
        return os.path.commonpath([child, parent]) == parent
    except ValueError:
        return False  # Different drives (e.g., SD card vs C: drive), so no overlap

def get_unique_path(destination_folder, filename):
    base, ext = os.path.splitext(filename)
    counter = 1
    new_path = os.path.join(destination_folder, filename)
    while os.path.exists(new_path):
        new_path = os.path.join(destination_folder, f"{base}_{counter}{ext}")
        counter += 1
    return new_path

def worker_thread(src_abs, dest_abs, include_subfolders, skip_junk, skip_other, mode):
    try:
        start_btn.config(state="disabled", text="Working...")
        progress_bar["value"] = 0
        progress_bar.config(mode="indeterminate")
        progress_bar.start(15)

        files_to_process = []
        folders_scanned = 0

        if include_subfolders:
            for root, dirs, files in os.walk(src_abs):
                # 1. Skip Destination folder if it's inside Source
                if is_subpath(root, dest_abs):
                    dirs[:] = []
                    continue

                # 2. Prune Android cache, hidden folders (starting with '.'), and system junk
                if skip_junk:
                    dirs[:] = [
                        d for d in dirs 
                        if d.lower() not in JUNK_FOLDERS and not d.startswith(".")
                    ]

                folders_scanned += 1
                if folders_scanned % 5 == 0:
                    status_label.config(
                        text=f"Scanning SD Card... ({folders_scanned} folders, {len(files_to_process)} files found)",
                        fg="#0078D7"
                    )

                for file in files:
                    if skip_junk and file.startswith("."):
                        continue
                    files_to_process.append(os.path.join(root, file))
        else:
            for item in os.listdir(src_abs):
                full_path = os.path.join(src_abs, item)
                if os.path.isfile(full_path):
                    files_to_process.append(full_path)

        progress_bar.stop()
        progress_bar.config(mode="determinate")

        total_files = len(files_to_process)
        if total_files == 0:
            status_label.config(text="No valid files found to process.", fg="orange")
            start_btn.config(state="normal", text="Start Extraction")
            return

        progress_bar["maximum"] = total_files
        count = 0

        for index, file_path in enumerate(files_to_process, start=1):
            filename = os.path.basename(file_path)
            _, ext = os.path.splitext(filename)
            ext = ext.lower()

            target_category = "Other"
            for category, extensions in FILE_CATEGORIES.items():
                if ext in extensions:
                    target_category = category
                    break

            # Skip unknown junk files if option is checked
            if target_category == "Other" and skip_other:
                progress_bar["value"] = index
                continue

            # Skip tiny cached icon images (< 15 KB) if Android junk filter is active
            if skip_junk and target_category == "Images":
                try:
                    if os.path.getsize(file_path) < 15360:  # 15 KB
                        progress_bar["value"] = index
                        continue
                except OSError:
                    pass

            # Show file size so user knows why a big video takes a few seconds
            try:
                size_mb = os.path.getsize(file_path) / (1024 * 1024)
                size_str = f"{size_mb:.1f} MB"
            except OSError:
                size_str = ""

            display_name = filename if len(filename) <= 28 else filename[:25] + "..."
            status_label.config(text=f"({index}/{total_files}) {display_name} [{size_str}]", fg="black")

            category_folder = os.path.join(dest_abs, target_category)
            os.makedirs(category_folder, exist_ok=True)

            dest_path = get_unique_path(category_folder, filename)
            try:
                if mode == "copy":
                    shutil.copy2(file_path, dest_path)
                else:
                    shutil.move(file_path, dest_path)
                count += 1
            except Exception as e:
                print(f"Skipped {filename}: {e}")

            progress_bar["value"] = index

        action_word = "Copied" if mode == "copy" else "Moved"
        status_label.config(text=f"Done! {action_word} {count} files.", fg="green")
        messagebox.showinfo("Complete", f"Successfully {action_word.lower()} {count} files to:\n{dest_abs}")

    except Exception as e:
        status_label.config(text=f"Error: {str(e)}", fg="red")
        messagebox.showerror("Error", f"An error occurred:\n{str(e)}")
    finally:
        progress_bar.stop()
        start_btn.config(state="normal", text="Start Extraction")

def start_extraction():
    src_dir = src_path.get()
    dest_dir = dest_path.get()

    if not src_dir or not os.path.exists(src_dir):
        messagebox.showwarning("Error", "Please select a valid Source folder.")
        return
    if not dest_dir:
        messagebox.showwarning("Error", "Please select a Destination folder.")
        return

    src_abs = os.path.abspath(src_dir)
    dest_abs = os.path.abspath(dest_dir)

    t = threading.Thread(
        target=worker_thread,
        args=(src_abs, dest_abs, scan_subfolders.get(), skip_android_junk.get(), skip_other_files.get(), action_mode.get()),
        daemon=True
    )
    t.start()

# --- GUI Setup ---
app = tk.Tk()
app.title("SD Card & Folder Extractor")
app.geometry("480x420")
app.resizable(False, False)

src_path = tk.StringVar()
dest_path = tk.StringVar()
scan_subfolders = tk.BooleanVar(value=True)
skip_android_junk = tk.BooleanVar(value=True)
skip_other_files = tk.BooleanVar(value=True)
action_mode = tk.StringVar(value="copy")

# 1. Source Folder
tk.Label(app, text="1. Select SD Card or Source Folder:", font=("Segoe UI", 9, "bold")).pack(anchor="w", padx=20, pady=(15, 2))
src_frame = tk.Frame(app)
src_frame.pack(padx=20, fill="x")
tk.Entry(src_frame, textvariable=src_path, width=46, font=("Segoe UI", 9)).pack(side="left", padx=(0, 5), ipady=3)
tk.Button(src_frame, text="Browse", width=10, command=lambda: src_path.set(filedialog.askdirectory() or src_path.get())).pack(side="right")

# 2. Destination Folder
tk.Label(app, text="2. Select Destination on PC:", font=("Segoe UI", 9, "bold")).pack(anchor="w", padx=20, pady=(12, 2))
dest_frame = tk.Frame(app)
dest_frame.pack(padx=20, fill="x")
tk.Entry(dest_frame, textvariable=dest_path, width=46, font=("Segoe UI", 9)).pack(side="left", padx=(0, 5), ipady=3)
tk.Button(dest_frame, text="Browse", width=10, command=lambda: dest_path.set(filedialog.askdirectory() or dest_path.get())).pack(side="right")

# Options
tk.Checkbutton(app, text="Include all subfolders", variable=scan_subfolders, font=("Segoe UI", 9)).pack(anchor="w", padx=18, pady=(10, 2))
tk.Checkbutton(app, text="Skip Android system/cache folders & thumbnails (Fast)", variable=skip_android_junk, font=("Segoe UI", 9)).pack(anchor="w", padx=18, pady=2)
tk.Checkbutton(app, text="Ignore unknown 'Other' files (only extract known media/docs)", variable=skip_other_files, font=("Segoe UI", 9)).pack(anchor="w", padx=18, pady=(2, 8))

mode_frame = tk.Frame(app)
mode_frame.pack(anchor="w", padx=20)
tk.Label(mode_frame, text="Action:", font=("Segoe UI", 9, "bold")).pack(side="left", padx=(0, 10))
tk.Radiobutton(mode_frame, text="Copy files (Safe)", variable=action_mode, value="copy", font=("Segoe UI", 9)).pack(side="left", padx=(0, 10))
tk.Radiobutton(mode_frame, text="Move files", variable=action_mode, value="move", font=("Segoe UI", 9)).pack(side="left")

# Progress Bar & Live Status
progress_bar = ttk.Progressbar(app, orient="horizontal", length=440, mode="determinate")
progress_bar.pack(padx=20, pady=(15, 5))

status_label = tk.Label(app, text="Ready", font=("Segoe UI", 9), fg="gray")
status_label.pack(pady=(0, 8))

start_btn = tk.Button(
    app, 
    text="Start Extraction", 
    bg="#0078D7", 
    fg="white", 
    font=("Segoe UI", 10, "bold"),
    padx=20, 
    pady=5,
    command=start_extraction
)
start_btn.pack(pady=5)

app.mainloop()