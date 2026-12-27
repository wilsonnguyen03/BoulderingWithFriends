# Decision log

## D001: Instance segmentation, colour as post-processing
**Date:** 2026-10-07
**Context:** The application identifies all climbs within the image and then groups the hold together to form routes which are based on their colour.
**Options:** (a) detection with colour classes, (b) segmentation with colour classes, (c) segmentation of `hold`/`volume` only, colour extracted from mask pixels afterwards.
**Decision:** (c). 
**Why:** This is because the current datasets dont have colour classes, this extra step is what we need to do. Option (a) are BBoxs which would pollute the color of the climb due to the background colour. (b) is costly and thus has limited datasets.
**Revisit if:** 

## D002: Model family and version
**Date:** 2026-10-11
**Context:** Need an instance segmentation model that runs in real time on a phone and exports easily to mobile formats. Ultralytics' YOLO models cover this in one package.
**Options:**
- Mask R-CNN: accurate two-stage model, but slow and awkward on mobile.
- Transformer models (Mask2Former, RF-DETR seg): strong accuracy, heavier, less mature mobile export.
- SAM as the product model: segments anything, but has no concept of "hold" and is too heavy for real-time phone use.
- Ultralytics YOLO-seg: YOLOv8, YOLO11, YOLO26.
**Decision:** Ultralytics YOLO-seg. Version chosen empirically between YOLO11-seg and YOLO26-seg, trained on identical data and settings, compared on mask mAP (val and test) and phone latency. YOLOv8 dropped as superseded by YOLO11 at similar accuracy with fewer parameters.
**Why:** Real-time speed, small model sizes, and one-line export to ONNX, CoreML and TFLite. The training code is the same for both versions, so comparing them costs one extra run, and a measured result beats a paper argument. YOLO26's claimed advantages (NMS-free inference, better small objects, cleaner masks) all matter for this app, but they are vendor claims to verify on this data.
**Licence note:** Ultralytics models are AGPL-3.0. Distributing an app built on them requires open-sourcing the app or buying an enterprise licence. Fine for an open portfolio project.
**Revisit if:** 

## D003: Training data sources
**Date:** 2026-10-11
**Context:** Need enough hold and volume masks to fine-tune a pretrained YOLO-seg model, from varied gyms, cameras and lighting, so the model learns what holds look like rather than what one dataset looks like. Masks are required (not boxes) because colour is extracted from mask pixels.
**Options:**
- Pwals Bouldering Holds (Roboflow): 50 images, instance segmentation, 16 colour classes, CC BY 4.0.
- Cruming climb-ddaij (Roboflow): 7,482 images, instance segmentation, hold and volume, CC BY 4.0. Whole-wall photos.
- Spraywall spraywall-y1fye (Roboflow): ~3,000 images, instance segmentation, ['hold', 'volume'], CC BY 4.0, whole-wall photos
- Others considered, see D004.
**Decision:** Use all three as the training pool. Remap all classes to `0 = hold`, `1 = volume`. Pwals' colour labels are kept in a side file to evaluate colour grouping.
**Why:** Cruming provides volume and both target classes. Spraywall adds walls and cameras from a different source. Pwals is small, but its colour labels are the only free ground truth for evaluating the colour grouping step. Roughly 10,000 images before deduplication is ample for fine-tuning from COCO-pretrained weights; more data of the same kind would add less than variety.
**Known risks:** Public Roboflow datasets are frequently re-uploads of each other, so overlap between sources is likely. Cruming's many identical image sizes suggest one app or camera, possibly many photos per wall. Both are handled by deduplication and grouped splitting (D-later).
**Revisit if:** d

## D005: Download raw data, ignore Roboflow's preprocessing and splits
**Date:** 2026-10-07
**Context:** Roboflow dataset versions often come pre-stretched to 640x640, pre-augmented, and pre-split randomly into train, valid and test.
**Options:**
- Download the author's existing versions as they are.
- Fork each dataset and generate a clean version.
**Decision:** Fork every source and generate a version with Auto-Orient on, no resize, no other preprocessing, and no augmentation. Download via script (`src/download.py`). Pool each source's train, valid and test folders and build a new split.
**Why:**
- **No resize:** stretching to a square distorts aspect ratios and hold shapes. Ultralytics resizes correctly during training.
- **No augmentation:** pre-augmented copies of one photo can land in both train and test, inflating scores. Ultralytics augments randomly during training instead.
- **Auto-Orient kept:** phone photos are often stored sideways with a rotation flag; Auto-Orient applies it so images and labels line up.
- **Own split:** Roboflow splits randomly by image, which cannot handle duplicates across sources or repeated photos of the same wall.
**Revisit if:**


---

## D006: Test sets come from outside the training pool
**Date:** 2026-10-07
**Context:** The app will be used on phone photos of gyms the model has never seen. Most training data is web or app photos from other gyms, so there is a real distribution shift between training and use.
**Options:**
- Carve a test set from the merged training pool.
- Build test sets from sources never used in training.
**Decision:** Two external test sets, never trained on:
- **Test A:** 50 to 100 phone photos from Brisbane gyms, hand-labelled. Measures the real product.
- **Test B:** Heidelberg indoor climbing hold and route segmentation data (Kaggle). Different gyms and cameras, with route labels for evaluating colour grouping.
Validation for tuning comes from a grouped split of the training pool.
**Why:** A test set carved from the training pool shares sources, cameras and possibly walls with training data, so it overstates real performance. External test sets measure generalisation to unseen gyms, which is what matters, and make leakage structurally impossible. Two independent unseen-gym sets give a stronger claim than one.
**Revisit if:**


## D007: v2 beta planning as a timeboxed feasibility spike
**Date:** 2026-10-07
**Context:** A possible v2 feature: given a chosen route, plan the moves (which limb on which hold, in what order) and animate a figure climbing it. Hard problem: a single photo loses depth, hold usability is not visible from a mask, and almost no paired photo-and-beta data exists.
**Options:**
- Build it as a full v2 feature.
- Leave it as a roadmap line only.
- Run a timeboxed feasibility spike.
**Decision:** One-week spike, after the YOLO baseline is trained and before phone optimisation. Runs on hand-labelled holds, so it is fully decoupled from the v1 model.
- **Question:** given hold positions and climber height, does search produce betas a climber would call plausible?
- **Method:** state is which hold each hand and foot is on; moves change one limb within reach limits derived from height; A* search from start to top hold; 2D stick figure animated with inverse kinematics.
- **Evaluation:** compare against filmed climbs (own videos, climber heights noted) and The Way Up dataset; plus a plausibility check with climbing friends.
- **Go:** plausible betas on most easy routes (V0 to V2). **No-go:** cannot, with a written explanation of why.
**Why:** Decoupling means it cannot block v1. Writing go/no-go criteria before starting keeps it a spike rather than an open-ended detour. Data it needs (scale reference, wall angle, route info, climb videos) is captured during v1 gym photo sessions because it cannot be added afterwards.
**Revisit if:**

## D008: Visual audit of all images from datasets
**Date:** 2026-10-19
**Context:** Checked 20 random images per source with masks drawn on (`src/visualise.py`, seed 0).
**Findings:** Alright pretty decent. Only concern I saw was like overlapping items, such as holds on ontop of volume. 
Should the colour of the hold be the same as volume? No right. For training it should be okay though because alot of these are good.
**Decision:** Keep all sources. No relabelling needed.
**Revisit if:** the model systematically misses holds mounted on volumes. Then check whether those holds are missing labels in training data.

## D009: Copies are grouped before any split
The raw `korean` and `spraywall` data contain pre-augmented copies (11,306 images, about 2,175 distinct original filenames, heavy overlap between sources). D003's figure of about 10,000 was before deduplication and overstates the variety. D008 is to be revisited for volume labels in photos found only in `spraywall`.
