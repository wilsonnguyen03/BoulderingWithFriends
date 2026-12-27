"""Draw masks on a random sample of spraywall photos that have no volume labels.

"Photo" means one original file name. A photo is eligible if it appears only in
spraywall and none of its copies has a volume label. This only writes pictures
to look at. It does not remove or relabel anything.

Usage (from the repo root, after python ml/build_registry.py):
    python ml/audit_no_volumes.py
"""

import csv
import random
import re
from collections import defaultdict
from pathlib import Path

import cv2
import yaml

from visualize import MAX_WIDTH, draw, load_polygons, read_image, write_image

# ---- Config -----------------------------------------------------------------
REGISTRY_PATH = Path("ml/experiments/registry/registry.csv")
DATA_YAML = Path("data/raw/spraywall/data.yaml")
OUT_DIR = Path("data/audit/spraywall_no_volumes")
SAMPLE_SIZE = 50
SEED = 0

# Roboflow names files "<original name>_<extension>.rf.<id>.<extension>"
ROBOFLOW_SUFFIX = re.compile(r"_(jpe?g|png|webp|bmp|heic)\.rf\.[0-9A-Za-z]+$", re.IGNORECASE)


def original_name(image_path):
    """File name without Roboflow's suffix, so copies of a photo share it."""
    return ROBOFLOW_SUFFIX.sub("", Path(image_path).stem)


def eligible_photos(rows):
    """Return {name: [rows]} for spraywall-only photos with no volume labels."""
    copies = defaultdict(list)
    for row in rows:  # all sources, so we can tell which names are spraywall only
        copies[original_name(row["image_path"])].append(row)

    return {
        name: group
        for name, group in copies.items()
        if all(row["source"] == "spraywall" and row["volumes"] == "0" for row in group)
    }


def has_fill_border(img):
    """Guess whether an image was rotated: a corner is one flat dark colour."""
    corners = [img[:10, :10], img[:10, -10:], img[-10:, :10], img[-10:, -10:]]
    # A real photo has some noise even in dark areas; rotation fill has none.
    return any(c.std() < 1 and c.mean() < 128 for c in corners)


def is_greyscale(img):
    """True if the blue, green and red channels are (almost) the same."""
    blue, green, red = cv2.split(img)
    return cv2.absdiff(blue, green).mean() < 2 and cv2.absdiff(green, red).mean() < 2


def pick_copy(group):
    """Choose one copy: unrotated first, then colour, then by file name."""
    group = sorted(group, key=lambda row: row["image_path"])
    if len(group) == 1:
        return group[0]

    def penalty(row):
        img = read_image(Path(row["image_path"]))
        return has_fill_border(img), is_greyscale(img)  # False sorts before True

    return min(group, key=penalty)  # ties keep the first, so file name order


def main():
    with REGISTRY_PATH.open(newline="", encoding="utf-8") as f:
        photos = eligible_photos(list(csv.DictReader(f)))
    names = yaml.safe_load(DATA_YAML.read_text(encoding="utf-8"))["names"]

    # Sort before sampling so the same seed always picks the same photos
    sample = sorted(random.Random(SEED).sample(sorted(photos), SAMPLE_SIZE))
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    for number, name in enumerate(sample, start=1):
        row = pick_copy(photos[name])
        img = read_image(Path(row["image_path"]))
        h, w = img.shape[:2]
        img = draw(img, load_polygons(Path(row["label_path"]), names, w, h))

        if w > MAX_WIDTH:
            scale = MAX_WIDTH / w
            img = cv2.resize(img, None, fx=scale, fy=scale)

        write_image(OUT_DIR / f"{number:02d}_{name[:60]}.jpg", img)

    print(f"{len(photos)} eligible photos, {len(sample)} drawn to {OUT_DIR}")


if __name__ == "__main__":
    main()
