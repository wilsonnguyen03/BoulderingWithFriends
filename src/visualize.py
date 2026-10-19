"""
Draw labelled segmentation masks on randomly chosen images from chosen source and is indifferent to folder [train,test,valid].
Chosen n images from chosen dataset will be saved to an audit folder for visual inspection.

Usage: python src/visualise.py data/raw/cruming [n_images]
"""

import random
import sys
from pathlib import Path

import cv2
import numpy as np
import yaml

HOLD_COLOUR = (0, 255, 0)     # green (OpenCV uses BGR, not RGB)
VOLUME_COLOUR = (0, 0, 255)   # red
MAX_WIDTH = 1600              # shrink big images so they're quick to view : more accesible on phones

def read_image(path):
    # cv2.imread fails on Windows paths with non-English characters,
    # so read the bytes with numpy and decode them instead
    return cv2.imdecode(np.fromfile(str(path), dtype=np.uint8), cv2.IMREAD_COLOR)

def write_image(path, img):
    ok, buffer = cv2.imencode(".jpg", img)
    if ok:
        buffer.tofile(str(path))

def load_polygons(label_path, names, w, h):
    """Return a list of (is_volume, points) for every object in a label file."""
    polygons = []
    for line in label_path.read_text().splitlines():
        parts = line.split()
        if len(parts) < 7:  # The first number in parts is the class index [0: hold, 1: volume], the rest alternating pairs of x,y coordinates. So in total 7 means 1 class + 3 points which is the smallest amount for a polygon to form.
            continue
        is_volume = names[int(parts[0])] == "volume"
        pts = np.array(parts[1:], dtype=float).reshape(-1, 2)
        pts = (pts * [w, h]).astype(np.int32)
        polygons.append((is_volume, pts))
    return polygons

def draw(img, polygons):
    h, w = img.shape[:2]
    thickness = max(2, w // 500)

    # Fill masks on a copy, then blend at 30% so the hold underneath stays visible
    overlay = img.copy()
    for is_volume, pts in polygons:
        cv2.fillPoly(overlay, [pts], VOLUME_COLOUR if is_volume else HOLD_COLOUR)
    img = cv2.addWeighted(overlay, 0.3, img, 0.7, 0)

    # Solid outlines on top, so mask edges are easy to judge
    for is_volume, pts in polygons:
        cv2.polylines(img, [pts], True, VOLUME_COLOUR if is_volume else HOLD_COLOUR, thickness)
    return img


def main():
    root = Path(sys.argv[1])
    n = int(sys.argv[2]) if len(sys.argv) > 2 else 20
    names = yaml.safe_load((root / "data.yaml").read_text())["names"]

    out_dir = Path("data/audit") / root.name
    out_dir.mkdir(parents=True, exist_ok=True)

    random.seed(0)
    images = sorted(root.glob("*/images/*"))
    for img_path in random.sample(images, min(n, len(images))):
        label_path = img_path.parent.parent / "labels" / f"{img_path.stem}.txt"
        img = read_image(img_path)
        if img is None or not label_path.exists():
            print(f"Skipped {img_path.name}: missing image or label")
            continue

        h, w = img.shape[:2]
        polygons = load_polygons(label_path, names, w, h)
        img = draw(img, polygons)

        if w > MAX_WIDTH:
            scale = MAX_WIDTH / w
            img = cv2.resize(img, None, fx=scale, fy=scale)

        write_image(out_dir / f"{img_path.stem}.jpg", img)
        n_vol = sum(v for v, _ in polygons)
        print(f"{img_path.name[:40]}: {len(polygons) - n_vol} holds, {n_vol} volumes")

    print(f"Saved to {out_dir}")


if __name__ == "__main__":
    main()