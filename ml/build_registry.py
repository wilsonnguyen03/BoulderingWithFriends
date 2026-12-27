"""Build the image registry: one row per image in the training pool.

The registry is an inventory. It looks at data/raw and writes down what is there.
It does not remove, relabel, remap or split anything. Problems are reported.
The train/valid/test folders of each source are pooled (decision D005), but
each row remembers which folder its image came from.

Usage (from the repo root): python ml/build_registry.py
"""

import csv
import hashlib
from collections import Counter
from pathlib import Path

import yaml

from visualize import read_image  # Windows-safe image loading

# ---- Config -----------------------------------------------------------------
RAW_DIR = Path("data/raw")
SOURCES = ["pwals", "korean", "spraywall"]  # "korean" is Cruming climb-ddaij
FOLDERS = ["train", "valid", "test"]        # Roboflow's own split folders
IMAGE_SUFFIXES = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}

OUT_DIR = Path("ml/experiments/registry")
REGISTRY_PATH = OUT_DIR / "registry.csv"
ISSUES_PATH = OUT_DIR / "issues.csv"

REGISTRY_COLUMNS = [
    "source", "roboflow_folder", "image_path", "label_path",
    "width", "height", "holds", "volumes", "raw_classes", "bad_lines",
    "status", "image_sha256", "label_sha256",
]
ISSUE_COLUMNS = ["source", "roboflow_folder", "path", "problem"]


def sha256_of(path):
    """Fingerprint of a file's bytes. Identical files give identical values."""
    return hashlib.sha256(path.read_bytes()).hexdigest()


def class_kind(name):
    """Say whether a raw class name is a hold or a volume, or None if neither.

    This is only used for counting. The label files are not changed.
    """
    if name == "volume":
        return "volume"
    if name == "hold" or name.endswith("-hold"):  # pwals: "blue-hold" etc.
        return "hold"
    return None


def parse_line(line, names):
    """Return the class name of one label line, or None if the line is invalid.

    A valid segmentation line is: class_id x1 y1 x2 y2 x3 y3 ...
    with at least 3 points and every coordinate between 0 and 1.
    """
    parts = line.split()
    # 1 class id + 3 points = 7 values, and x/y come in pairs, so the total is odd.
    # A bounding box line (5 values) fails this test.
    if len(parts) < 7 or len(parts) % 2 == 0:
        return None
    try:
        class_id = int(parts[0])
        coords = [float(value) for value in parts[1:]]
    except ValueError:  # something that is not a number
        return None
    if not 0 <= class_id < len(names):
        return None
    if not all(0.0 <= value <= 1.0 for value in coords):
        return None
    return names[class_id]


def read_labels(label_path, names):
    """Count the objects per class in a label file, and the invalid lines.

    Returns None if the file is not valid UTF-8 text, so it cannot be read.
    """
    try:
        text = label_path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        return None

    classes = Counter()
    bad_lines = 0
    for line in text.splitlines():
        if not line.strip():  # ignore blank lines
            continue
        name = parse_line(line, names)
        if name is None:
            bad_lines += 1
        else:
            classes[name] += 1
    return classes, bad_lines


def image_size(image_path):
    """Return (width, height), or None if the image cannot be decoded."""
    if image_path.stat().st_size == 0:  # OpenCV raises an error on empty input
        return None
    img = read_image(image_path)  # applies the EXIF rotation flag, if any
    if img is None:
        return None
    height, width = img.shape[:2]
    return width, height


def describe_image(source, folder, image_path, names):
    """Build the registry row for one image, plus a list of its problems."""
    label_path = RAW_DIR / source / folder / "labels" / f"{image_path.stem}.txt"
    row = {
        "source": source,
        "roboflow_folder": folder,
        "image_path": image_path.as_posix(),  # forward slashes on every OS
        "image_sha256": sha256_of(image_path),
    }
    problems = []

    size = image_size(image_path)
    if size is None:
        problems.append("unreadable_image")
    else:
        row["width"], row["height"] = size

    if not label_path.exists():
        problems.append("missing_label")
    else:
        row["label_path"] = label_path.as_posix()
        row["label_sha256"] = sha256_of(label_path)  # bytes, so always works
        counts = read_labels(label_path, names)
        if counts is None:  # the count columns stay blank: they are unknown
            problems.append("label_not_utf8")
        else:
            classes, bad_lines = counts
            row["holds"] = sum(n for name, n in classes.items() if class_kind(name) == "hold")
            row["volumes"] = sum(n for name, n in classes.items() if class_kind(name) == "volume")
            row["raw_classes"] = ";".join(f"{name}:{n}" for name, n in sorted(classes.items()))
            row["bad_lines"] = bad_lines
            if not classes and bad_lines == 0:
                problems.append("empty_label")
            if bad_lines:
                problems.append("bad_label_lines")

    row["status"] = ";".join(problems) or "ok"
    return row, problems


def scan_folder(source, folder, names):
    """Return the registry rows and the issues for one source/folder."""
    rows, issues = [], []

    def add_issue(path, problem):
        issues.append({"source": source, "roboflow_folder": folder,
                       "path": path.as_posix(), "problem": problem})

    image_dir = RAW_DIR / source / folder / "images"
    label_dir = RAW_DIR / source / folder / "labels"

    image_stems = set()
    for path in sorted(image_dir.glob("*"), key=lambda p: p.name):
        if path.suffix.lower() not in IMAGE_SUFFIXES:
            add_issue(path, "not_an_image_file")
            continue
        if path.stem in image_stems:  # a.jpg and a.png would share a.txt
            add_issue(path, "two_images_share_one_label")
        image_stems.add(path.stem)

        row, problems = describe_image(source, folder, path, names)
        rows.append(row)
        for problem in problems:
            add_issue(path, problem)

    # Orphans: label files with no image of the same name.
    for path in sorted(label_dir.glob("*"), key=lambda p: p.name):
        if path.suffix != ".txt" or path.stem not in image_stems:
            add_issue(path, "orphan_label_file")

    return rows, issues


def write_csv(path, columns, rows):
    # newline="" and a fixed line ending keep the output identical between runs
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=columns, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


def main():
    all_rows, all_issues = [], []

    for source in SOURCES:
        data_yaml = RAW_DIR / source / "data.yaml"
        if not data_yaml.exists():  # stop loudly instead of writing a partial registry
            raise SystemExit(f"Missing {data_yaml}. Run this from the repo root.")
        names = yaml.safe_load(data_yaml.read_text(encoding="utf-8"))["names"]

        print(f"\n{source}: {len(names)} raw classes: {', '.join(names)}")
        for name in names:
            if class_kind(name) is None:
                print(f"  UNEXPECTED class name: {name}")
                all_issues.append({"source": source, "roboflow_folder": "",
                                   "path": data_yaml.as_posix(),
                                   "problem": f"unexpected_class_name:{name}"})

        source_rows = []
        for folder in FOLDERS:
            rows, issues = scan_folder(source, folder, names)
            print(f"  {folder:5} {len(rows):5} images")
            source_rows += rows
            all_issues += issues

        # .get(..., 0) because rows without a label have no counts
        holds = sum(row.get("holds", 0) for row in source_rows)
        volumes = sum(row.get("volumes", 0) for row in source_rows)
        print(f"  total {len(source_rows):5} images, {holds} holds, {volumes} volumes")
        all_rows += source_rows

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    write_csv(REGISTRY_PATH, REGISTRY_COLUMNS, all_rows)
    write_csv(ISSUES_PATH, ISSUE_COLUMNS, all_issues)

    print(f"\n{len(all_rows)} rows written to {REGISTRY_PATH}")
    print(f"{len(all_issues)} issues written to {ISSUES_PATH}")
    for problem, n in sorted(Counter(issue["problem"] for issue in all_issues).items()):
        print(f"  {problem}: {n}")


if __name__ == "__main__":
    main()
