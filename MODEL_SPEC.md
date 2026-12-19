# Model spec

The contract between the ML workstream (`ml/`) and the app workstream (`app/`). The app builds against a stub model that follows this spec until the real model is ready. Changes to this file are made only when the user asks.

## Purpose and scope
TODO

## Input
TODO: image size, colour space, normalisation, orientation handling.

## Output
TODO: classes (`hold`, `volume`), mask format, confidence and NMS settings, max detections.

## Colour grouping
TODO: where it runs (app or model side) and what it receives.

## File format and export
TODO: CoreML / TFLite / ONNX, quantisation, file naming and versioning.

## Performance targets
TODO: latency on target phones, model size, accuracy.

## Stub model contract
TODO: what the stub returns so the app can be built before the real model exists.

## Changelog
TODO
