import os
from pathlib import Path

from dotenv import load_dotenv
from roboflow import Roboflow

# folder name -> (workspace, project, version)
SOURCES = {
    "pwals": ("wilson-nguyen", "bouldering-holds-9wavr-b4njw", 1),
    "korean": ("wilson-nguyen", "climb-ddaij-74jvt", 1),
    "spraywall": ("wilson-nguyen", "spraywall-y1fye-ncnio", 2),
}

RAW_DIR = Path("data/raw")


def main():
    load_dotenv()
    rf = Roboflow(api_key=os.environ["ROBOFLOW_API_KEY"])

    for name, (workspace, project_id, version_num) in SOURCES.items():
        out = RAW_DIR / name
        if out.exists():
            print(f"Skipping {name}: {out} already exists")
            continue
        project = rf.workspace(workspace).project(project_id)
        project.version(version_num).download("yolov8", location=str(out))
        print(f"Downloaded {name} to {out}")


if __name__ == "__main__":
    main()