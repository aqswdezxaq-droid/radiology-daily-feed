# Radiology Daily Feed

Public education only. This repository contains no personal workspace, account data or patient uploads. A scheduled GitHub Actions job checks the official Medical Segmentation Decathlon archives, GRAZPEDWRI-DX and Europe PMC at 03:17 UTC with a catch-up slot at 14:17 UTC. Run times may vary. Unverified article references are quarantined. No article figures are automatically published.

## Source and licence

Antonelli et al., [The Medical Segmentation Decathlon](https://www.nature.com/articles/s41467-022-30695-9), 2022. Thanks to BraTS, TCIA and Memorial Sloan Kettering and the Decathlon contributors. The adapted masks in masks/ are distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). They are reoriented and compressed. Pancreas retains the tumour class only. studies.json identifies each source, study and image byte range. The original images remain on the dataset host. The original archive URL is https://msd-for-monai.s3-us-west-2.amazonaws.com/Task followed by the task identifier and .tar.

## Scope

Only source-labelled benchmark studies in five predefined MSD tasks and the wrist radiograph collection qualify. Answer terms describe the dataset target, without patient histories or independent diagnosis. Validation covers the pinned licence manifest, training pair, mask classes, affine agreement, image encoding, target presence, checksums and duplicate source files. It cannot certify clinical accuracy. The source collections are finite. Failed checks are recorded for investigation. Use only for education. Do not rely on these images or answers for medical decisions.

The worker makes no paid API requests. Use standard hosted Linux runners in public repositories only. Keep write access restricted. Inspect the Actions log and studies.json for failures.

## Mobile study plates

The mobile/ directory contains selected axial sections and a colour overlay for each accepted MSD pair. The source credit, original study identifier, paper and licence are recorded per entry in mobile/cases.json. Sections are windowed and JPEG encoded. Adapted MSD previews and masks retain [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). They are for education only. Diagnostic interpretation requires the original studies and professional review.

## Web 1.0

Open https://aqswdezxaq-droid.github.io/radiology-daily-feed/ in Safari or a desktop browser. On iPhone, use Share → Add to Home Screen. The web application is for noncommercial education only. Asset licences and adaptations are listed in [credits](docs/credits.html), the individual case references, and the interventional gallery. No uploaded patient data is accepted. Public examples can contain pathology. Normal means that the named source explicitly labelled the particular exam as normal.

One case is reserved for each active Prague date. Practice uses a separate pool, excluding an open daily case. Case localisation compares the tapped pixel with a binary PNG made from the original mask on the designated section. MR targets include all nonzero annotated components. Points outside the annotation are scored as misses even if another finding exists. The four-choice exercise uses diagnoses from other examples as distractors, not a medical differential. Interventional cards refer to CIRSE patient information.

Six complete research volumes are in docs/series, independently gzip compressed. Geometry is canonical, with increasing array coordinates toward patient left, posterior and superior. The client verifies SHA-256 and length before displaying the data. The orthogonal reformats use source voxel spacing. The point intensity is not a calibrated clinical HU measurement. The rotatable previews are subsampled boundary projections of the segmentation masks and are unsuitable for planning or geometry measurements.

Browser storage is device-specific. Notes, saved items and results do not leave the browser automatically. Backups contain the user's notes and history. Use a unique passphrase and keep the exported file private. The backup format contains a four-byte ALF1 header, random 16-byte salt, 12-byte IV and Web Crypto AES-GCM ciphertext including the authentication tag. Key derivation uses PBKDF2-SHA256 with 600000 iterations. This protects the exported file only. Local browser storage is not encrypted by the app. No account or patient data should be entered. Cloud catalogue updates are independent of browser data.

Run node test_web.cjs with Node 22+ at the repo root and python3 -B test_agent.py before release. Local previews require a localhost HTTP server. The web app uses native canvas, DecompressionStream and Web Crypto. Visited assets may be cached subject to browser quotas. No offline guarantee applies to uncached files.

## Web 1.1

In Studium, tap while browsing to pin a voxel. Changing planes keeps that coordinate. The cyan cursor follows the active slice. Reset clears the marker. The image box uses physical dimensions and the raster fills that box, including in MR comparison. Overlays use display coordinates, while measurements use original voxel coordinates and spacing. Through-plane detail is limited by the acquisition. This release reuses the existing browser cache for the large series.

## Web 1.2

Studium groups CT with source slice spacing up to 1.3 mm. Spacing refers to the source voxel grid. Slice thickness is not inferred. New complete volumes include lung_022 (MSD), VSD001-2 (cadaveric knees), amos_0351 (abdomen) and pancreas_127 (MSD). Five additional MSD challenges include pancreas_127. The latter is also in the atlas. See docs/credits.html for licenses and attribution. Opening a full dataset from the atlas preserves the chosen structure outside test mode.

Each new CT image is ordered in independent gzip chunks of up to 48 axial planes. Each chunk has a compressed byte count and SHA-256 in series.json. Chunks decode sequentially into a single preallocated little-endian Int16 volume. Full resolution may require several hundred MB of working memory. Browser caches are subject to eviction.

## Web 1.3

Run python3 catalog.py after updating mobile/cases.json. The scheduled job does this automatically. The compatibility file remains available. The website uses a small manifest with shared text and SHA-256 named blocks of up to 256 records. It loads the bundled set first. Validated cloud blocks replace the live index together. The service worker can reuse unchanged blocks. A first visit requires all metadata blocks. Images and large volumes remain on demand.

Případy → Adaptivní trénink offers four choices, then three free-text attempts with optional hints, then two and one without hints. Four unaided successes among the last five distinct adaptive cases at a level promote the learner. Two successive failures on distinct cases lower the level. Weak regions receive higher sampling weights based on the last 40 training events, with a minimum of three relevant results per region. The daily challenge is independent. These are training rules, without clinical difficulty ratings.

Run node test_web.cjs and node test_scale.cjs with Node 22+ and Python 3. The second test uses temporary metadata derived from existing records. It measures uncompressed JSON sizes, local decoding and selection, checks promotion and demotion, and simulates a corrupt incremental update. It never publishes test records.


## Automated growth · Web 1.4

The public workflow runs batch.py on a standard public Linux runner. It checks the Prague date and the committed batch counter before importing. The shared daily target is six, with at most two per source. Reaching 1,000 unique IDs across docs/cases.json and mobile/cases.json stops imports. The scheduled job then only checks the plan. Availability, source quality, hosting capacity and workflow scheduling can affect totals. If fewer than three sources remain, the diversity cap intentionally reduces the daily rate. The goal concerns separate cases, not distinct diagnoses.

The MSD adapter checks a fixed manifest and accepts only annotated training pairs. The new hepatic vessel adapter keeps tumour class 2 only. The separate wrist.py adapter uses [GRAZPEDWRI-DX v2](https://doi.org/10.6084/m9.figshare.14825193.v2), Nagy et al. (2022), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) as stated in the [dataset paper](https://www.nature.com/articles/s41597-022-01328-z). It verifies the dataset version, pinned metadata and annotation hashes, ZIP CRC, projection, author labels and image dimensions. One initial AP view per patient with a fracture bounding box and a positive visibility tag is eligible. Uncertain diagnoses, casts and hardware are excluded. Export omits source filenames and clinical identifiers, redacts annotated text, adjusts contrast, creates a JPEG and adds a rectangle to the solution image. The first 20 SHA-256 characters of the original PNG identify its source. Box labels are excluded from pixel localisation. No new clinical validation is implied.

Inspect mobile/status.json for the latest check, batch totals and source split. studies.json contains cursors, MSD retrieval metadata and recent quarantine entries. The wrist records are web only. The UI shows the last status in Profil → Informace. Failed downloads are retried and an incomplete day can be topped up by the second run. The job rejects duplicate case IDs, repeated source credits and matching central JPEG hashes. Near-duplicates across datasets can still occur. Source articles in feed.json are quarantined. No model or metered API is used.

## Interactive atlas · Web 1.5

Atlas opens the thin abdominal CT. Select an anatomical region, search in the whole module or limit the index to the displayed plane. The viewer shows sampled axial slices. Pins are inside their source masks. Narrow viewports use numbered markers. Label density is limited, and the index retains all labelled structures. The filmstrip, arrow keys and wheel step through the available slices. Each locator contains one fixed source plane stored as little-endian Int16, shown with physical aspect ratio. Its horizontal line indicates the axial level. Selecting a height snaps to the nearest available slice. Only series with a full volume have the MPR link. No new expert review is implied. Run python3 test_atlas.py with NumPy and Pillow to verify positions and reference data.

## Brain CT and Czech educational report editor

Atlas opens the Muschelli CQ500 population template (CC BY-NC-SA 4.0, provenance and changes in docs/credits.html). The 0.5 mm grid is template spacing. Registered labels are estimates. The 352 consecutive 512 × 512 axial images use PNG window renders and JPEG thumbnails. MPR uses the rounded volume. The neck series is a 200 × 200 × 109 crop of TotalSegmentator v2 s1088 (CC BY 4.0), with 24 selected labels at 1.5 mm. This template is excluded from clinical cases.

Studium → Vzory popisů offers 8 CT and 10 radiograph examples. These independent teaching examples are not validated reports of the displayed images. Custom versions stay in localStorage per template and browser, outside the progress backup. Export as TXT before clearing site data. Never enter patient data.

## Czech image reporting practice

Studium → Popsat snímek starts a blind exercise. The report editor also links to practice by modality and body region, with an explicit random alternative where a match is unavailable. The 12 image-specific examples in docs/dictation.js use fixed catalog IDs and one bundled GRAZPEDWRI-DX image with its reference boxes. The two text fields are in memory only. Clinical prompts are educational context. The comparisons are original teaching summaries of selected images, not original clinical reports. New feed entries do not automatically qualify for this exercise.

## Supplemental head and neck series

Series 19 is the CQ500 CT template cropped to x 112–399, y 192–479 and z 32–175 in series 17. The Diedrichsen MNI dseg was mapped using numerical inversion of Muschelli's MNI-grid LPS displacement field, nearest-neighbour label sampling and intersection with the existing cerebellum. High residuals (≥0.3 mm) and sparse regions 9, 33 and 34 were excluded. The 31 labels are estimates, not CT findings. Geometric checks do not establish clinical accuracy.

Series 20 and 21 use different VerSe 2020 validation CTs, gl144 and verse549. The first uses z 55–179. The second uses z 1200–1459, reversed y, then y 120–407 and x 108–395. Spacing refers to voxel centers. Teaching points are view-only, outside volumetric segmentations and scored tests. Licenses and references in docs/credits.html.
