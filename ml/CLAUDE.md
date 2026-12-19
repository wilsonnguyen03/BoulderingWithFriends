# ML workstream rules

Applies to everything in `ml/`. Shared rules are in the root `CLAUDE.md`. Check `decision.md` (repo root) before design choices, and propose new decisions as text rather than editing it.

## Working with the user
- The user is learning and must be able to explain every line. Explain your reasoning.
- Prefer clear code over clever code.
- Do not write large pieces of code without walking through them.

## Data rules
- `data/raw/` is never modified. All cleaning writes new files elsewhere.
- Test sets come from outside the training pool: the Heidelberg dataset and the user's own gym photos.
- Splits are grouped by wall to prevent leakage.
- Split manifests live in `ml/splits/` and are never regenerated once locked.
- Pseudo-labels are train only.

## Code conventions
- Scripts run from the repo root (for example `python ml/visualize.py data/raw/pwals`), so paths like `data/raw` and `ml/splits` are relative to the repo root.
- Use pathlib. Keep config at the top of each script.

## Layout
- `ml/download.py`, `ml/inspect_dataset.py`, `ml/visualize.py`, `ml/build_registry.py`: dataset scripts.
- `ml/splits/`: locked split manifests.
- `ml/experiments/`: experiment outputs.
- `ml/requirements.txt`: Python dependencies.
- The model reaches the app only through `MODEL_SPEC.md`.
