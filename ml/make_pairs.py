"""Choose the image pairs that will be labelled by hand (ml/label_server.py).

The labels are later used to set and check the cut-offs for duplicate and
same-wall matching. Pairs come from four "buckets" so the set contains easy,
hard and negative examples. The labelling page never shows the bucket.

Usage (from the repo root, after python ml/group_duplicates.py):
    python ml/make_pairs.py
"""

import csv
import itertools
import random
import re
from collections import defaultdict
from pathlib import Path

import cv2
import numpy as np

from audit_no_volumes import pick_copy  # prefers an unrotated, colour copy

# ---- Config -----------------------------------------------------------------
GROUPS_PATH = Path("ml/experiments/registry/groups.csv")
PAIRS_PATH = Path("ml/labels/pairs.csv")  # committed, so labels stay meaningful
SEED = 0
N_COPIES = 30      # two copies from one filename group
N_SIMILAR = 80     # different groups whose thumbnails look alike
N_NEIGHBOURS = 40  # spraywall photos with nearby file numbers
N_RANDOM = 50      # different groups picked at random
NEIGHBOUR_GAP = 3  # "nearby" means the numbers differ by at most this
THUMB = 32         # thumbnails are THUMB x THUMB grey pixels

PAIR_COLUMNS = ["pair_id", "image_a", "image_b", "group_a", "group_b", "bucket", "similarity"]


def load_groups():
    """Return {group name: [rows]}, names and rows in a fixed order."""
    groups = defaultdict(list)
    with GROUPS_PATH.open(newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            groups[row["group_name"]].append(row)
    return {name: sorted(groups[name], key=lambda r: r["image_path"]) for name in sorted(groups)}


def thumbnail(image_path):
    """Small grey version of an image, scaled to mean 0 and length 1."""
    data = np.fromfile(image_path, dtype=np.uint8)
    # REDUCED_..._4 decodes at a quarter of the size, which is much faster
    grey = cv2.imdecode(data, cv2.IMREAD_REDUCED_GRAYSCALE_4)
    small = cv2.resize(grey, (THUMB, THUMB), interpolation=cv2.INTER_AREA).astype(np.float32)
    small -= small.mean()  # ignore overall brightness
    return small / (np.linalg.norm(small) + 1e-8)  # ignore overall contrast


def similar_pairs(groups):
    """For each group, its most similar other group. Returns [(score, a, b)].

    The score is the correlation of the two thumbnails (1 means identical),
    taking the best of the 8 ways to mirror and quarter-turn one of them.
    """
    names = list(groups)
    thumbs = [thumbnail(groups[name][0]["image_path"]) for name in names]
    base = np.stack([t.ravel() for t in thumbs])

    best = np.full((len(names), len(names)), -1.0, dtype=np.float32)
    for mirrored, turns in itertools.product([False, True], range(4)):
        variant = np.stack([np.rot90(np.fliplr(t) if mirrored else t, turns).ravel()
                            for t in thumbs])
        best = np.maximum(best, base @ variant.T)  # all pairs at once
    np.fill_diagonal(best, -np.inf)  # a group is not its own neighbour

    found = {}
    for i, j in enumerate(best.argmax(axis=1)):
        a, b = sorted((names[i], names[int(j)]))
        found[(a, b)] = round(float(best[i, j]), 4)
    return sorted(((score, a, b) for (a, b), score in found.items()), reverse=True)


def neighbour_pairs(groups):
    """Pairs of spraywall-only four-digit names that are close in number."""
    numbers = [name for name, rows in groups.items()
               if re.fullmatch(r"\d{4}", name) and all(r["source"] == "spraywall" for r in rows)]
    return [(a, b) for a, b in itertools.combinations(numbers, 2)
            if int(b) - int(a) <= NEIGHBOUR_GAP]


def main():
    if PAIRS_PATH.exists():  # labels refer to these pairs, so never replace them
        raise SystemExit(f"{PAIRS_PATH} already exists. Not overwriting it.")

    rng = random.Random(SEED)
    groups = load_groups()
    pairs = []  # (bucket, similarity, row a, row b)
    used = set()  # group pairs already taken, so no pair appears twice

    def add(bucket, a, b, score=""):
        used.add((a, b))
        pairs.append((bucket, score, pick_copy(groups[a]), pick_copy(groups[b])))

    # 1. Two different copies from the same filename group
    multi = [name for name, rows in groups.items() if len(rows) > 1]
    for name in rng.sample(multi, N_COPIES):
        row_a, row_b = rng.sample(groups[name], 2)
        pairs.append(("copies", "", row_a, row_b))

    # 2. Look-alikes, taken evenly from four bands so scores vary
    ranked = similar_pairs(groups)
    size = len(ranked) // 4
    for band in range(4):
        chunk = ranked[band * size:(band + 1) * size]
        for score, a, b in rng.sample(chunk, N_SIMILAR // 4):
            add("similar", a, b, score)

    # 3. Nearby file numbers: a guess at photos of the same wall
    candidates = [p for p in neighbour_pairs(groups) if p not in used]
    for a, b in rng.sample(candidates, N_NEIGHBOURS):
        add("neighbour", a, b)

    # 4. Random pairs: almost always different
    names = list(groups)
    added = 0
    while added < N_RANDOM:
        a, b = sorted(rng.sample(names, 2))
        if (a, b) not in used:
            add("random", a, b)
            added += 1

    rng.shuffle(pairs)  # so the order gives no hint about the bucket
    PAIRS_PATH.parent.mkdir(parents=True, exist_ok=True)
    with PAIRS_PATH.open("w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(PAIR_COLUMNS)
        for pair_id, (bucket, score, row_a, row_b) in enumerate(pairs, start=1):
            if rng.random() < 0.5:  # random left/right
                row_a, row_b = row_b, row_a
            writer.writerow([pair_id, row_a["image_path"], row_b["image_path"],
                             row_a["group_name"], row_b["group_name"], bucket, score])
    print(f"{len(pairs)} pairs written to {PAIRS_PATH}")


if __name__ == "__main__":
    main()
