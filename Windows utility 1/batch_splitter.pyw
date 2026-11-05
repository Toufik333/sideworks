import os
import re
import shutil
import threading
import tkinter as tk
from tkinter import filedialog, messagebox, ttk

def natural_sort_key(filename):
    """Sorts 'file_2.jpg' before 'file_10.jpg' instead of ASCII order."""
    return [int(text) if text.isdigit() else text.lower() for text in re.split(r'(\d+)', filename)]

def get_unique_path(destination_folder, filename):
    """Prevents overwriting if a duplicate filename exists inside a Part folder."""
    base, ext = os.path.splitext(filename)
    counter = 1
    new_path = os.path.join(destination_folder, filename)
    while os.path.exists(new_path):
        new_path = os.path.join(destination_folder, f"{base}_{counter}{ext}")
        counter += 1
    return new_path

def split_single_folder(folder_path, batch_size):
    """Checks if a folder has > batch_size files and moves them into Part 1, Part 2, etc."""
    try:
        items = os.listdir(folder_path)
    except PermissionError:
        return 0, 0

    # Collect only loose files (ignore subfolders and hidden system files like desktop.ini)
    files = [
        f for f in items
        if os.path.isfile(os.path.join(folder_path, f))
        and not f.startswith(".")
        and f.lower() not in ("desktop.ini", "thumbs.db")
    ]

    # Only split if file count strictly exceeds the threshold (e.g., > 10)
    if len(files) <= batch_size:
        return 0, 0

    files.sort(key=natural_sort_key)

    # Check if Part folders already exist so we don't overfill them on re-runs
    part_num = 1
    moved_count = 0
    parts_used = set()

    for filename in files:
        # Find the first Part folder that currently has fewer than batch_size files
        while True:
            part_folder_name = f"Part {part_num}"
            part_folder_path = os.path.join(folder_path, part_folder_name)
            if os.path.exists(part_folder_path):
                existing_files = [
                    x for x in os.listdir(part_folder_path)
                    if os.path.isfile(os.path.join(part_folder_path, x))
                ]
                if len(existing_files) >= batch_size:
                    part_num += 1
                    continue
            break

        os.makedirs(part_folder_path, exist_ok=True)
        parts_used.add(part_num)

        src_file = os.path.join(folder_path, filename)
        dest_file = get_unique_path(part_folder_path, filename)

        try:
            shutil.move(src_file, dest_file)
            moved_count += 1
        except Exception as e:
            print(f"Skipped {filename}: {e}")

    return moved_count, len(parts_used)

def worker_thread(target_dir, batch_size, include_subfolders):
    try:
        start_btn.config(state="disabled", text="Working...")
        progress_bar["value"] = 0

        folders_to_check = []
        if include_subfolders:
            for root, dirs, _ in os.walk(target_dir):
                # Do not go inside existing "Part X" folders to split them again
                dirs[:] = [
                    d for d in dirs
                    if not re.match(r'^part\s+\d+$', d.lower()) and not d.startswith(".")
                ]
                folders_to_check.append(root)
        else:
            folders_to_check.append(target_dir)

        total_folders = len(folders_to_check)
        progress_bar["maximum"] = max(total_folders, 1)

        total_moved = 0
        total_parts = 0
        folders_split = 0

        for idx, folder in enumerate(folders_to_check, start=1):
            folder_name = os.path.basename(folder) or folder
            status_label.config(text=f"Checking ({idx}/{total_folders}): {folder_name[:32]}", fg="#0078D7")

            moved, parts = split_single_folder(folder, batch_size)
            if moved > 0:
                total_moved += moved
                total_parts += parts
                folders_split += 1

            progress_bar["value"] = idx

        if total_moved == 0:
            status_label.config(text=f"No folders had more than {batch_size} files.", fg="orange")
            messagebox.showinfo("No Action Needed", f"No folders contained more than {batch_size} files.")
        else:
            status_label.config(
                text=f"Done! Moved {total_moved} files into {total_parts} Part folders.",
                fg="green"
            )
            messagebox.showinfo(
                "Complete",
                f"Split {folders_split} folder(s)!\nMoved {total_moved} files into {total_parts} 'Part' folders."
            )

    except Exception as e:
        status_label.config(text=f"Error: {str(e)}", fg="red")
        messagebox.showerror("Error", str(e))
    finally:
        start_btn.config(state="normal", text="Split into Parts")

def start_splitting():
    target_dir = folder_path.get()
    if not target_dir or not os.path.exists(target_dir):
        messagebox.showwarning("Error", "Please select a valid folder first.")
        return

    try:
        batch_size = int(batch_size_var.get())
        if batch_size < 1:
            raise ValueError
    except ValueError:
        messagebox.showwarning("Error", "Files per Part must be a valid number (1 or greater).")
        return

    t = threading.Thread(
        target=worker_thread,
        args=(os.path.abspath(target_dir), batch_size, scan_subfolders.get()),
        daemon=True
    )
    t.start()

# --- GUI Setup ---
app = tk.Tk()
app.title("Folder Batch Splitter (Part 1, Part 2...)")
app.geometry("460x320")
app.resizable(False, False)

folder_path = tk.StringVar()
batch_size_var = tk.StringVar(value="10")
scan_subfolders = tk.BooleanVar(value=False)

# 1. Target Folder
tk.Label(app, text="Select Folder to Split into Parts:", font=("Segoe UI", 9, "bold")).pack(anchor="w", padx=20, pady=(15, 2))
folder_frame = tk.Frame(app)
folder_frame.pack(padx=20, fill="x")
tk.Entry(folder_frame, textvariable=folder_path, width=44, font=("Segoe UI", 9)).pack(side="left", padx=(0, 5), ipady=3)
tk.Button(folder_frame, text="Browse", width=10, command=lambda: folder_path.set(filedialog.askdirectory() or folder_path.get())).pack(side="right")

# 2. Batch Size Input (Default: 10)
settings_frame = tk.Frame(app)
settings_frame.pack(anchor="w", padx=20, pady=(15, 5))
tk.Label(settings_frame, text="Files per 'Part' folder (Threshold & Limit):", font=("Segoe UI", 9, "bold")).pack(side="left", padx=(0, 10))
tk.Spinbox(settings_frame, from_=1, to=1000, textvariable=batch_size_var, width=8, font=("Segoe UI", 9)).pack(side="left", ipady=2)

# 3. Subfolder Option
tk.Checkbutton(
    app,
    text="Also check and split all subfolders inside this folder",
    variable=scan_subfolders,
    font=("Segoe UI", 9)
).pack(anchor="w", padx=18, pady=(5, 10))

# Progress Bar & Status
progress_bar = ttk.Progressbar(app, orient="horizontal", length=420, mode="determinate")
progress_bar.pack(padx=20, pady=(10, 5))

status_label = tk.Label(app, text="Ready (Folders with ≤ 10 files will be left untouched)", font=("Segoe UI", 9), fg="gray")
status_label.pack(pady=(0, 8))

start_btn = tk.Button(
    app,
    text="Split into Parts",
    bg="#0078D7",
    fg="white",
    font=("Segoe UI", 10, "bold"),
    padx=20,
    pady=5,
    command=start_splitting
)
start_btn.pack(pady=5)

app.mainloop()