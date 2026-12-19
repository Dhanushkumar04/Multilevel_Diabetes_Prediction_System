import os
import re

src_dir = r"c:\Users\Dhanush\Desktop\Diabetes\frontend\src"

def process_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # Match `dark:` followed by any non-whitespace and non-quote characters
    # e.g. dark:bg-slate-900, dark:hover:bg-slate-600, dark:border-slate-700/50
    new_content = re.sub(r'\s*\bdark:[^\s"\']+', '', content)
    
    if new_content != content:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(new_content)
        print(f"Modified: {filepath}")

for root, dirs, files in os.walk(src_dir):
    for file in files:
        if file.endswith(('.jsx', '.js', '.html', '.css')):
            process_file(os.path.join(root, file))

print("Done.")
