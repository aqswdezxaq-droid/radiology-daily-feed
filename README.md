# Radiology Daily Feed

Public education only. This repository contains no personal workspace, account data or patient uploads. A scheduled GitHub Actions job checks the official Medical Segmentation Decathlon archives and Europe PMC at 03:17 UTC. Run times may vary. Unverified article references are quarantined. No article figures are automatically published.

## Source and licence

Antonelli et al., [The Medical Segmentation Decathlon](https://www.nature.com/articles/s41467-022-30695-9), 2022. Thanks to BraTS, TCIA and Memorial Sloan Kettering and the Decathlon contributors. The adapted masks in masks/ are distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). They are reoriented and compressed. Pancreas retains the tumour class only. studies.json identifies each source, study and image byte range. The original images remain on the dataset host. The original archive URL is https://msd-for-monai.s3-us-west-2.amazonaws.com/Task followed by the task identifier and .tar.

## Scope

Only source-labelled benchmark studies in four predefined tasks qualify. Answer terms describe the dataset target, without patient histories or independent diagnosis. Validation covers the pinned licence manifest, training pair, mask classes, affine agreement, image encoding, target presence, checksums and duplicate source files. It cannot certify clinical accuracy. The source collections are finite. Failed checks are recorded for investigation. Use only for education. Do not rely on these images or answers for medical decisions.

The worker makes no paid API requests. Use standard hosted Linux runners in public repositories only. Keep write access restricted. Inspect the Actions log and studies.json for failures.

## Mobile study plates

The mobile/ directory contains selected axial sections and a colour overlay for each accepted MSD pair. The source credit, original study identifier, paper and licence are recorded per entry in mobile/cases.json. Sections are windowed and JPEG encoded. Adapted MSD previews and masks retain [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). They are for education only. Diagnostic interpretation requires the original studies and professional review.
