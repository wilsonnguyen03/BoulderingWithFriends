"""Group copies of the same photo by their original file name (option A).

Roboflow renames files to "<original name>_<extension>.rf.<id>.<extension>".
Images that share an original name, in any source, go in one group. This only
reports the groups. It does not remove, relabel, split or pick a copy to keep.

Usage (from the repo root, after python ml/build_registry.py):
    python ml/group_duplicates.py
"""

import csv
import re
from collections import Counter, defaultdict
from pathlib import Path

# ---- Config -----------------------------------------------------------------
REGISTRY_PATH = Path("ml/experiments/registry/registry.csv")
GROUPS_PATH = Path("ml/experiments/registry/groups.csv")  # this folder is ignored by git
SHOW_LARGEST = 10

GROUP_COLUMNS = [
    "group_id", "group_name", "group_size", "generic_name",
    "source", "roboflow_folder", "image_path", "width", "height",
]

ROBOFLOW_SUFFIX = re.compile(r"_(jpe?g|png|webp|bmp|heic)\.rf\.[0-9A-Za-z]+$", re.IGNORECASE)
# Some files were uploaded with an extension already in the name ("542_jpeg")
LEFTOVER_EXTENSION = re.compile(r"_(jpg|jpeg|png)$", re.IGNORECASE)

# Names that two unrelated photos could easily both have: only digits, or a
# common word with an optional number, or anything of 4 characters or fewer.
GENERIC_NAME = re.compile(
    r"\d+|.{1,4}|(image|img|images|photo|picture|download|unnamed|untitled|"
    r"screenshot|screen[-_ ]?shot|asset|image-asset|wall|climbing|bouldering)"
    r"([-_ ]?\(?\d*\)?)?",
    re.IGNORECASE,
)


def original_name(image_path):
    """File name without Roboflow's suffix and at most one leftover extension,
    so copies of a photo share it."""
    name = ROBOFLOW_SUFFIX.sub("", Path(image_path).stem)
    return LEFTOVER_EXTENSION.sub("", name)  # "$" means only the last one


def is_generic(name):
    """True if the whole name matches GENERIC_NAME, so it deserves a manual look."""
    return GENERIC_NAME.fullmatch(name) is not None


def group_rows(rows):
    """Return {original name: [registry rows]}, with names in sorted order."""
    groups = defaultdict(list)
    for row in rows:
        groups[original_name(row["image_path"])].append(row)
    return {name: groups[name] for name in sorted(groups)}


def write_groups(groups):
    """Write one row per image, saying which group it belongs to."""
    with GROUPS_PATH.open("w", newline="", encoding="utf-8") as f:
        # extrasaction="ignore" drops the registry columns we do not repeat here
        writer = csv.DictWriter(f, GROUP_COLUMNS, extrasaction="ignore", lineterminator="\n")
        writer.writeheader()
        for group_id, (name, rows) in enumerate(groups.items(), start=1):
            for row in rows:
                writer.writerow({**row, "group_id": group_id, "group_name": name,
                                 "group_size": len(rows), "generic_name": int(is_generic(name))})


def print_report(groups):
    images = sum(len(rows) for rows in groups.values())
    print(f"{images} images in {len(groups)} groups")

    print("\nGroup size -> number of groups")
    for size, count in sorted(Counter(len(rows) for rows in groups.values()).items()):
        print(f"  {size:3} -> {count}")

    # "korean+spraywall" means the group has images from both of those sources
    by_sources = defaultdict(list)
    for rows in groups.values():
        by_sources["+".join(sorted({row["source"] for row in rows}))].append(len(rows))
    print("\nSources in the group -> groups, images")
    for sources, sizes in sorted(by_sources.items()):
        print(f"  {sources:20} {len(sizes):5} groups {sum(sizes):6} images")

    print(f"\nLargest {SHOW_LARGEST} groups")
    largest = sorted(groups.items(), key=lambda item: (-len(item[1]), item[0]))
    for name, rows in largest[:SHOW_LARGEST]:
        per_source = Counter(row["source"] for row in rows)
        print(f"  {len(rows):3}  {name}  {dict(sorted(per_source.items()))}")

    generic = [name for name, rows in groups.items() if is_generic(name) and len(rows) > 1]
    print(f"\n{len(generic)} groups with more than one image have a generic-looking name")


def main():
    with REGISTRY_PATH.open(newline="", encoding="utf-8") as f:
        groups = group_rows(csv.DictReader(f))
    write_groups(groups)
    print_report(groups)
    print(f"\nWritten to {GROUPS_PATH}")


if __name__ == "__main__":
    main()
