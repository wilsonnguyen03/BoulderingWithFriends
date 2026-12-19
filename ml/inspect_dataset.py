"""Quick sanity check of a YOLO-format dataset folder."""
import sys
from pathlib import Path

import yaml
from PIL import Image

root = Path(sys.argv[1])
print("classes:", yaml.safe_load((root / "data.yaml").read_text())["names"])

for split in ["train", "valid", "test"]:
    images = sorted((root / split / "images").glob("*"))
    labels = list((root / split / "labels").glob("*.txt"))
    print(f"\n{split}: {len(images)} images, {len(labels)} label files")
    if not images:
        continue
    print("  first image size:", Image.open(images[0]).size)
    lines = (root / split / "labels" / f"{images[0].stem}.txt").read_text().splitlines()
    if lines:
        parts = lines[0].split()
        print(f"  first label: class {parts[0]}, {len(parts) - 1} coordinates")