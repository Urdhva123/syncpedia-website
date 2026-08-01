# Syncpedia Design Baseline

Generated: 2026-07-26T12:27:44.333Z

## Baseline contract

- Source of truth: current live production pages on `www.syncpedia.in`, `students.syncpedia.in`, and `admin.syncpedia.in`.
- Viewports: mobile `390×844`, tablet `768×1024`, desktop `1440×1000`, device scale factor `1`, light color scheme.
- Capture method: Playwright Chromium, full-page screenshots, web fonts awaited, lazy content pre-scrolled, animations paused immediately before capture.
- Pixel acceptance threshold: `0–1%` mismatch for anti-aliasing/rendering noise only. Any larger difference must be reported with page, viewport, selector, and computed property before migration continues.
- Do not overwrite this directory during migration. Post-stage captures must go into a separate `artifacts/design-diffs/<stage>/` directory.

## Capture completeness

- Pages inventoried: **51**
- Full-page screenshots: **153**
- Failures: **0**
- Artifact size at generation: approximately **70 MB**
- Canonical computed-style dataset: `artifacts/design-baseline/computed-styles.json`.
- Canonical animation dataset: `artifacts/design-baseline/animations.json`.
- Canonical page inventory: `artifacts/design-baseline/page-inventory.json`.

## Page inventory

### www
- `about.html` → https://www.syncpedia.in/about.html
- `blogs.html` → https://www.syncpedia.in/blogs.html
- `contact.html` → https://www.syncpedia.in/contact.html
- `course-details.html` → https://www.syncpedia.in/course-details.html
- `course-policy.html` → https://www.syncpedia.in/course-policy.html
- `courses.html` → https://www.syncpedia.in/courses.html
- `dashboard.html` → https://www.syncpedia.in/dashboard.html
- `index.html` → https://www.syncpedia.in/
- `job-apply.html` → https://www.syncpedia.in/job-apply.html
- `license.html` → https://www.syncpedia.in/license.html
- `login.html` → https://www.syncpedia.in/login.html
- `mentor-details.html` → https://www.syncpedia.in/mentor-details.html
- `mentors.html` → https://www.syncpedia.in/mentors.html
- `payments.html` → https://www.syncpedia.in/payments.html
- `privacy.html` → https://www.syncpedia.in/privacy.html
- `refunds.html` → https://www.syncpedia.in/refunds.html
- `signup.html` → https://www.syncpedia.in/signup.html
- `stories.html` → https://www.syncpedia.in/stories.html
- `style-guide.html` → https://www.syncpedia.in/style-guide.html
- `terms.html` → https://www.syncpedia.in/terms.html

### blogs
- `blogs/17-creator-economy-startups-to-watch-in-2026-according-to-vcs.html` → https://www.syncpedia.in/blogs/17-creator-economy-startups-to-watch-in-2026-according-to-vcs.html
- `blogs/2026-july-21-turtle-rock-on-mars.html` → https://www.syncpedia.in/blogs/2026-july-21-turtle-rock-on-mars.html
- `blogs/2026-july-24-rcw-86-historical-supernova-remnant.html` → https://www.syncpedia.in/blogs/2026-july-24-rcw-86-historical-supernova-remnant.html
- `blogs/a-primer-on-factory-economics-for-startups.html` → https://www.syncpedia.in/blogs/a-primer-on-factory-economics-for-startups.html
- `blogs/agriculture-climate-environment-energy-food-june-2026-funding-opportunities-50.html` → https://www.syncpedia.in/blogs/agriculture-climate-environment-energy-food-june-2026-funding-opportunities-50.html
- `blogs/argonne-to-lead-ai-research-projects-under-the-department-of-energy-s-genesis.html` → https://www.syncpedia.in/blogs/argonne-to-lead-ai-research-projects-under-the-department-of-energy-s-genesis.html
- `blogs/california-and-new-york-weaken-climate-rules-as-red-states-ramp-up-green-energ.html` → https://www.syncpedia.in/blogs/california-and-new-york-weaken-climate-rules-as-red-states-ramp-up-green-energ.html
- `blogs/call-for-technology-innovation-awards-grant-united-states.html` → https://www.syncpedia.in/blogs/call-for-technology-innovation-awards-grant-united-states.html
- `blogs/cross-border-alliance-to-fuel-real-estate-tech-innovation.html` → https://www.syncpedia.in/blogs/cross-border-alliance-to-fuel-real-estate-tech-innovation.html
- `blogs/editorial-don-t-shortchange-us-medical-research.html` → https://www.syncpedia.in/blogs/editorial-don-t-shortchange-us-medical-research.html
- `blogs/exclusive-can-the-us-and-its-allies-break-china-s-grip-on-rare-earths-and-ai-t.html` → https://www.syncpedia.in/blogs/exclusive-can-the-us-and-its-allies-break-china-s-grip-on-rare-earths-and-ai-t.html
- `blogs/how-to-update-data-privacy-tools-to-cut-cybersecurity-risk-in-the-ai-era.html` → https://www.syncpedia.in/blogs/how-to-update-data-privacy-tools-to-cut-cybersecurity-risk-in-the-ai-era.html
- `blogs/nasa-s-roman-space-telescope-could-reveal-black-holes-ripping-up-stars-it-s-se.html` → https://www.syncpedia.in/blogs/nasa-s-roman-space-telescope-could-reveal-black-holes-ripping-up-stars-it-s-se.html
- `blogs/office-of-environmental-and-energy-coordination.html` → https://www.syncpedia.in/blogs/office-of-environmental-and-energy-coordination.html
- `blogs/on-the-importance-of-funding-scientific-and-medical-research-letter.html` → https://www.syncpedia.in/blogs/on-the-importance-of-funding-scientific-and-medical-research-letter.html
- `blogs/open-weights-and-american-ai-leadership.html` → https://www.syncpedia.in/blogs/open-weights-and-american-ai-leadership.html
- `blogs/pentagon-s-special-ops-office-to-host-rapid-tech-innovation-event.html` → https://www.syncpedia.in/blogs/pentagon-s-special-ops-office-to-host-rapid-tech-innovation-event.html
- `blogs/powering-america-s-genesis-mission-microsoft-s-commitment-to-scientific-discov.html` → https://www.syncpedia.in/blogs/powering-america-s-genesis-mission-microsoft-s-commitment-to-scientific-discov.html
- `blogs/servicenow-goes-all-in-on-cybersecurity-as-ai-risk-keeps-ceos-awake-at-night.html` → https://www.syncpedia.in/blogs/servicenow-goes-all-in-on-cybersecurity-as-ai-risk-keeps-ceos-awake-at-night.html
- `blogs/unprecedented-ai-technology-acted-on-its-own-in-hack-of-another-company.html` → https://www.syncpedia.in/blogs/unprecedented-ai-technology-acted-on-its-own-in-hack-of-another-company.html
- `blogs/ut-secures-20m-nsf-grant-to-pioneer-breakthroughs-in-automated-materials-disco.html` → https://www.syncpedia.in/blogs/ut-secures-20m-nsf-grant-to-pioneer-breakthroughs-in-automated-materials-disco.html
- `blogs/weak-yen-gives-tokyo-edge-in-global-startup-race-koike-says.html` → https://www.syncpedia.in/blogs/weak-yen-gives-tokyo-edge-in-global-startup-race-koike-says.html
- `blogs/white-house-launches-gold-eagle-ai-cybersecurity-clearinghouse.html` → https://www.syncpedia.in/blogs/white-house-launches-gold-eagle-ai-cybersecurity-clearinghouse.html
- `blogs/why-one-of-the-world-s-largest-health-databases-matters.html` → https://www.syncpedia.in/blogs/why-one-of-the-world-s-largest-health-databases-matters.html

### students
- `students/dashboard.html` → https://students.syncpedia.in/dashboard.html
- `students/index.html` → https://students.syncpedia.in/
- `students/job-apply.html` → https://students.syncpedia.in/job-apply.html
- `students/login.html` → https://students.syncpedia.in/login.html
- `students/signup.html` → https://students.syncpedia.in/signup.html

### admin
- `admin/dashboard.html` → https://admin.syncpedia.in/dashboard.html
- `admin/index.html` → https://admin.syncpedia.in/

## Screenshot locations

- mobile (390×844): `artifacts/design-baseline/screenshots/mobile/`
- tablet (768×1024): `artifacts/design-baseline/screenshots/tablet/`
- desktop (1440×1000): `artifacts/design-baseline/screenshots/desktop/`

## Redirect observations

- https://www.syncpedia.in/dashboard.html → https://students.syncpedia.in/dashboard.html
- https://www.syncpedia.in/job-apply.html → https://students.syncpedia.in/login.html?next=job-apply.html
- https://www.syncpedia.in/login.html → https://students.syncpedia.in/login.html
- https://www.syncpedia.in/signup.html → https://students.syncpedia.in/signup.html
- https://students.syncpedia.in/job-apply.html → https://students.syncpedia.in/login.html?next=job-apply.html
- https://admin.syncpedia.in/dashboard.html → https://admin.syncpedia.in/index.html

## Unique computed colors (101)

- `color(srgb 0.117647 0.117647 0.117647 / 0.22)`
- `color(srgb 0.223529 0.223529 0.223529)`
- `color(srgb 0.488235 0.488235 0.488235)`
- `color(srgb 0.629412 0.629412 0.629412)`
- `color(srgb 0.811765 0.792157 0.760784)`
- `color(srgb 0.868863 0.957333 0.89898)`
- `color(srgb 0.876471 0.876471 0.876471)`
- `color(srgb 0.882118 0.936471 0.988706)`
- `color(srgb 0.920392 0.958824 0.805098)`
- `color(srgb 0.956078 0.945098 0.935686)`
- `color(srgb 1 0.67 0.540588)`
- `color(srgb 1 0.915882 0.663529)`
- `color(srgb 1 0.916 0.883059)`
- `color(srgb 1 0.954706 0.818824)`
- `oklab(0.321899 0.000356198 0.00190428)`
- `oklab(0.331105 0.0003916 0.00209891)`
- `oklab(0.344425 0.000442566 0.00237867)`
- `oklab(0.385297 0.000597049 0.00322627)`
- `oklab(0.397064 0.00064099 0.00346762)`
- `oklab(0.413965 0.000703897 0.00381238)`
- `oklab(0.464372 0.000889388 0.00482968)`
- `oklab(0.479015 0.000942898 0.00512248)`
- `oklab(0.499446 0.00101708 0.00552924)`
- `oklab(0.559213 0.00123241 0.00670909)`
- `oklab(0.57624 0.00129335 0.00704275)`
- `oklab(0.600011 0.0013782 0.00750694)`
- `oklab(0.668414 0.00162064 0.00883413)`
- `oklab(0.68796 0.00168949 0.00921122)`
- `oklab(0.714717 0.00178346 0.0097261)`
- `oklab(0.791256 0.0020512 0.0111915)`
- `oklab(0.813031 0.00212705 0.0116066)`
- `oklab(0.840273 0.00222178 0.012125)`
- `rgb(0, 0, 0)`
- `rgb(102, 102, 102)`
- `rgb(119, 119, 119)`
- `rgb(128, 128, 128)`
- `rgb(154, 150, 144)`
- `rgb(17, 17, 17)`
- `rgb(174, 255, 0)`
- `rgb(18, 140, 71)`
- `rgb(187, 187, 187)`
- `rgb(207, 230, 213)`
- `rgb(22, 136, 74)`
- `rgb(221, 213, 204)`
- `rgb(221, 221, 221)`
- `rgb(226, 240, 184)`
- `rgb(227, 220, 214)`
- `rgb(228, 221, 213)`
- `rgb(232, 226, 218)`
- `rgb(232, 248, 238)`
- `rgb(236, 234, 228)`
- `rgb(236, 236, 236)`
- `rgb(238, 238, 238)`
- `rgb(240, 196, 25)`
- `rgb(242, 242, 242)`
- `rgb(242, 84, 113)`
- `rgb(243, 243, 243)`
- `rgb(248, 246, 241)`
- `rgb(250, 249, 246)`
- `rgb(250, 250, 250)`
- `rgb(251, 250, 246)`
- `rgb(255, 102, 42)`
- `rgb(255, 122, 77)`
- `rgb(255, 133, 85)`
- `rgb(255, 134, 87)`
- `rgb(255, 222, 123)`
- `rgb(255, 255, 255)`
- `rgb(30, 30, 30)`
- `rgb(31, 111, 184)`
- `rgb(42, 42, 42)`
- `rgb(43, 74, 58)`
- `rgb(46, 187, 94)`
- `rgb(47, 191, 99)`
- `rgb(47, 44, 40)`
- `rgb(59, 183, 94)`
- `rgb(61, 58, 54)`
- `rgb(75, 26, 17)`
- `rgb(75, 72, 68)`
- `rgb(84, 150, 231)`
- `rgb(85, 81, 76)`
- `rgb(88, 165, 239)`
- `rgb(90, 169, 240)`
- `rgb(90, 81, 72)`
- `rgb(90, 86, 79)`
- `rgb(99, 37, 31)`
- `rgba(0, 0, 0, 0.05)`
- `rgba(20, 20, 20, 0.78)`
- `rgba(20, 20, 20, 0.8)`
- `rgba(227, 220, 214, 0.85)`
- `rgba(227, 220, 214, 0.95)`
- `rgba(255, 255, 255, 0.08)`
- `rgba(255, 255, 255, 0.12)`
- `rgba(255, 255, 255, 0.18)`
- `rgba(255, 255, 255, 0.2)`
- `rgba(255, 255, 255, 0.55)`
- `rgba(255, 255, 255, 0.7)`
- `rgba(255, 255, 255, 0.72)`
- `rgba(255, 255, 255, 0.78)`
- `rgba(255, 255, 255, 0.92)`
- `rgba(30, 30, 30, 0.16)`
- `rgba(30, 30, 30, 0.45)`

## Font combinations (233)

Each entry is `family | size | weight | line-height | letter-spacing`. Counts and page/viewport occurrences remain in the JSON dataset.

- `"Just Me Again Down Here", cursive | 13.5px | 400 | 22.95px | -0.54px`
- `"Just Me Again Down Here", cursive | 24px | 400 | 24px | -0.96px`
- `"Just Me Again Down Here", cursive | 28px | 400 | 28px | -1.12px`
- `"Just Me Again Down Here", cursive | 32px | 400 | 38px | -1.28px`
- `Fustat, sans-serif | 7px | 400 | 24px | -0.32px`
- `Fustat, sans-serif | 7px | 400 | 24px | -0.28px`
- `Fustat, sans-serif | 8px | 400 | 24px | -0.32px`
- `Fustat, sans-serif | 8px | 400 | 24px | -0.28px`
- `Fustat, sans-serif | 9px | 400 | 24px | -0.32px`
- `Fustat, sans-serif | 9px | 700 | 10.8px | -0.36px`
- `Fustat, sans-serif | 9px | 400 | 24px | -0.28px`
- `Fustat, sans-serif | 10px | 400 | 24px | -0.32px`
- `Fustat, sans-serif | 10px | 700 | 24px | -0.32px`
- `Fustat, sans-serif | 10px | 700 | 24px | normal`
- `Fustat, sans-serif | 10px | 400 | 24px | -0.28px`
- `Fustat, sans-serif | 10px | 700 | 24px | -0.28px`
- `Fustat, sans-serif | 10px | 700 | 24px | 0.2px`
- `Fustat, sans-serif | 10px | 400 | 24px | normal`
- `Fustat, sans-serif | 11px | 400 | 24px | -0.32px`
- `Fustat, sans-serif | 11px | 400 | 24px | normal`
- `Fustat, sans-serif | 11px | 700 | 24px | -0.32px`
- `Fustat, sans-serif | 11px | 400 | 24px | -0.28px`
- `Fustat, sans-serif | 11px | 700 | 24px | -0.28px`
- `Fustat, sans-serif | 11px | 800 | 24px | -0.11px`
- `Fustat, sans-serif | 11px | 600 | 24px | -0.32px`
- `Fustat, sans-serif | 11px | 800 | 24px | 0.44px`
- `Fustat, sans-serif | 11px | 600 | 24px | -0.28px`
- `Fustat, sans-serif | 11px | 800 | 24px | 0.88px`
- `Fustat, sans-serif | 11.6667px | 400 | 24px | -0.28px`
- `Fustat, sans-serif | 12px | 700 | 24px | -0.32px`
- `Fustat, sans-serif | 12px | 900 | 24px | -0.32px`
- `Fustat, sans-serif | 12px | 700 | 24px | normal`
- `Fustat, sans-serif | 12px | 600 | 24px | -0.32px`
- `Fustat, sans-serif | 12px | 800 | 24px | -0.24px`
- `Fustat, sans-serif | 12px | 500 | 24px | -0.32px`
- `Fustat, sans-serif | 12px | 700 | 24px | -0.28px`
- `Fustat, sans-serif | 12px | 900 | 24px | -0.28px`
- `Fustat, sans-serif | 12px | 600 | 24px | -0.28px`
- `Fustat, sans-serif | 12px | 500 | 24px | -0.28px`
- `Fustat, sans-serif | 12px | 800 | 24px | 0.72px`
- `Fustat, sans-serif | 12px | 800 | 16.2px | -0.32px`
- `Fustat, sans-serif | 12px | 400 | 24px | -0.32px`
- `Fustat, sans-serif | 12px | 800 | 16.2px | -0.28px`
- `Fustat, sans-serif | 12px | 400 | 24px | -0.28px`
- `Fustat, sans-serif | 12px | 700 | 24px | 0.24px`
- `Fustat, sans-serif | 12px | 400 | 16.2px | -0.32px`
- `Fustat, sans-serif | 12px | 400 | 17.4px | -0.32px`
- `Fustat, sans-serif | 12px | 400 | 16.2px | -0.28px`
- `Fustat, sans-serif | 12px | 400 | 17.4px | -0.28px`
- `Fustat, sans-serif | 12px | 700 | 18px | -0.32px`
- `Fustat, sans-serif | 12px | 500 | 18px | -0.32px`
- `Fustat, sans-serif | 12px | 700 | 18px | -0.28px`
- `Fustat, sans-serif | 12px | 500 | 18px | -0.28px`
- `Fustat, sans-serif | 13px | 400 | 24px | normal`
- `Fustat, sans-serif | 13px | 900 | 24px | normal`
- `Fustat, sans-serif | 13px | 700 | 24px | -0.13px`
- `Fustat, sans-serif | 13px | 900 | 24px | -0.13px`
- `Fustat, sans-serif | 13px | 500 | 22.1px | -0.32px`
- `Fustat, sans-serif | 13px | 400 | 24px | -0.32px`
- `Fustat, sans-serif | 13px | 700 | 24px | -0.32px`
- `Fustat, sans-serif | 13px | 900 | 24px | -0.32px`
- `Fustat, sans-serif | 13px | 700 | 22.1px | -0.32px`
- `Fustat, sans-serif | 13px | 800 | 24px | -0.26px`
- `Fustat, sans-serif | 13px | 500 | 22.1px | -0.28px`
- `Fustat, sans-serif | 13px | 400 | 24px | -0.28px`
- `Fustat, sans-serif | 13px | 700 | 24px | -0.28px`
- `Fustat, sans-serif | 13px | 900 | 24px | -0.28px`
- `Fustat, sans-serif | 13px | 700 | 22.1px | -0.28px`
- `Fustat, sans-serif | 13px | 700 | 24px | -0.26px`
- `Fustat, sans-serif | 13px | 800 | 24px | -0.32px`
- `Fustat, sans-serif | 13px | 800 | 21.45px | -0.32px`
- `Fustat, sans-serif | 13px | 400 | 18.2px | -0.32px`
- `Fustat, sans-serif | 13px | 600 | 21.45px | -0.32px`
- `Fustat, sans-serif | 13px | 400 | 18.85px | -0.32px`
- `Fustat, sans-serif | 13px | 600 | 24px | -0.32px`
- `Fustat, sans-serif | 13px | 700 | 24px | 0.78px`
- `Fustat, sans-serif | 13px | 800 | 24px | -0.28px`
- `Fustat, sans-serif | 13px | 800 | 21.45px | -0.28px`
- `Fustat, sans-serif | 13px | 400 | 18.2px | -0.28px`
- `Fustat, sans-serif | 13px | 600 | 21.45px | -0.28px`
- `Fustat, sans-serif | 13px | 400 | 18.85px | -0.28px`
- `Fustat, sans-serif | 13px | 600 | 24px | -0.28px`
- `Fustat, sans-serif | 13px | 600 | 24px | normal`
- `Fustat, sans-serif | 13.3333px | 400 | 24px | -0.32px`
- `Fustat, sans-serif | 13.5px | 400 | 22.95px | -0.32px`
- `Fustat, sans-serif | 13.5px | 700 | 22.95px | -0.32px`
- `Fustat, sans-serif | 13.5px | 400 | 22.95px | -0.28px`
- `Fustat, sans-serif | 13.5px | 700 | 22.95px | -0.28px`
- `Fustat, sans-serif | 14px | 700 | 16.8px | -0.28px`
- `Fustat, sans-serif | 14px | 400 | 20.3px | -0.32px`
- `Fustat, sans-serif | 14px | 700 | 24px | -0.28px`
- `Fustat, sans-serif | 14px | 500 | 21.7px | -0.32px`
- `Fustat, sans-serif | 14px | 500 | 24px | normal`
- `Fustat, sans-serif | 14px | 400 | 24px | -0.28px`
- `Fustat, sans-serif | 14px | 400 | 24px | normal`
- `Fustat, sans-serif | 14px | 400 | 20.3px | -0.28px`
- `Fustat, sans-serif | 14px | 400 | 24px | 3px`
- `Fustat, sans-serif | 14px | 500 | 21.7px | -0.28px`
- `Fustat, sans-serif | 14px | 800 | 24px | -0.28px`
- `Fustat, sans-serif | 14px | 700 | 24px | -0.32px`
- `Fustat, sans-serif | 14px | 400 | normal | normal`
- `Fustat, sans-serif | 14px | 800 | 24px | -0.32px`
- `Fustat, sans-serif | 14px | 800 | 24px | normal`
- `Fustat, sans-serif | 14px | 800 | normal | normal`
- `Fustat, sans-serif | 14px | 400 | 24px | -0.32px`
- `Fustat, sans-serif | 14px | 700 | 24px | normal`
- `Fustat, sans-serif | 14px | 400 | 23.1px | -0.32px`
- `Fustat, sans-serif | 14px | 600 | 20.3px | -0.32px`
- `Fustat, sans-serif | 14px | 400 | 21px | -0.32px`
- `Fustat, sans-serif | 14px | 600 | 23.1px | -0.32px`
- `Fustat, sans-serif | 14px | 400 | 23.1px | -0.28px`
- `Fustat, sans-serif | 14px | 600 | 20.3px | -0.28px`
- `Fustat, sans-serif | 14px | 400 | 21px | -0.28px`
- `Fustat, sans-serif | 14px | 600 | 23.1px | -0.28px`
- `Fustat, sans-serif | 14px | 400 | 23.8px | -0.17px`
- `Fustat, sans-serif | 15px | 500 | 21.75px | -0.15px`
- `Fustat, sans-serif | 15px | 700 | 24px | -0.3px`
- `Fustat, sans-serif | 15px | 600 | 20.25px | -0.3px`
- `Fustat, sans-serif | 15px | 400 | 22.5px | -0.32px`
- `Fustat, sans-serif | 15px | 400 | 22px | -0.32px`
- `Fustat, sans-serif | 15px | 800 | 16.65px | -0.3px`
- `Fustat, sans-serif | 15px | 400 | 22.5px | -0.28px`
- `Fustat, sans-serif | 15px | 400 | 22px | -0.28px`
- `Fustat, sans-serif | 15px | 500 | 24px | -0.32px`
- `Fustat, sans-serif | 15px | 500 | 24px | -0.28px`
- `Fustat, sans-serif | 15px | 400 | 24.75px | -0.32px`
- `Fustat, sans-serif | 15px | 700 | 24px | -0.32px`
- `Fustat, sans-serif | 15px | 800 | 20.25px | -0.32px`
- `Fustat, sans-serif | 15px | 800 | 24.75px | 1.2px`
- `Fustat, sans-serif | 15px | 500 | 24.75px | -0.32px`
- `Fustat, sans-serif | 15px | 700 | 16.65px | -0.6px`
- `Fustat, sans-serif | 15px | 400 | 24.75px | -0.28px`
- `Fustat, sans-serif | 15px | 700 | 24px | -0.28px`
- `Fustat, sans-serif | 15px | 800 | 20.25px | -0.28px`
- `Fustat, sans-serif | 15px | 500 | 24.75px | -0.28px`
- `Fustat, sans-serif | 15px | 400 | 23.25px | -0.32px`
- `Fustat, sans-serif | 15px | 400 | 23.25px | -0.28px`
- `Fustat, sans-serif | 15px | 500 | 21.75px | -0.32px`
- `Fustat, sans-serif | 15px | 500 | 21.75px | -0.28px`
- `Fustat, sans-serif | 15px | 700 | 21.75px | -0.32px`
- `Fustat, sans-serif | 15px | 900 | 21.75px | -0.32px`
- `Fustat, sans-serif | 15px | 700 | 21.75px | -0.28px`
- `Fustat, sans-serif | 15px | 900 | 21.75px | -0.28px`
- `Fustat, sans-serif | 15px | 700 | 20.25px | -0.3px`
- `Fustat, sans-serif | 16px | 400 | 24px | -0.32px`
- `Fustat, sans-serif | 16px | 400 | 24px | normal`
- `Fustat, sans-serif | 16px | 500 | 24px | -0.32px`
- `Fustat, sans-serif | 16px | 700 | 24px | -0.32px`
- `Fustat, sans-serif | 16px | 400 | 24px | 3px`
- `Fustat, sans-serif | 16px | 800 | 24px | -0.32px`
- `Fustat, sans-serif | 16px | 800 | 18.4px | -0.48px`
- `Fustat, sans-serif | 16px | 700 | 24px | normal`
- `Fustat, sans-serif | 16px | 700 | 24px | -0.28px`
- `Fustat, sans-serif | 16px | 400 | 24px | -0.28px`
- `Fustat, sans-serif | 17px | 400 | 26.35px | -0.32px`
- `Fustat, sans-serif | 17px | 400 | 26.35px | -0.28px`
- `Fustat, sans-serif | 17px | 700 | 24px | -0.34px`
- `Fustat, sans-serif | 17px | 400 | 28.9px | -0.17px`
- `Fustat, sans-serif | 18px | 800 | 22.5px | -0.36px`
- `Fustat, sans-serif | 18px | 400 | 27px | -0.36px`
- `Fustat, sans-serif | 18px | 700 | 21.6px | -0.36px`
- `Fustat, sans-serif | 18px | 400 | 26.1px | -0.36px`
- `Fustat, sans-serif | 18px | 700 | 19.8px | -0.54px`
- `Fustat, sans-serif | 18px | 600 | 30.6px | -0.17px`
- `Fustat, sans-serif | 18px | 900 | 30.6px | -0.17px`
- `Fustat, sans-serif | 19px | 700 | 21.09px | -0.38px`
- `Fustat, sans-serif | 19px | 700 | 24px | -0.32px`
- `Fustat, sans-serif | 19px | 700 | 24px | -0.28px`
- `Fustat, sans-serif | 20px | 700 | 22.2px | -0.4px`
- `Fustat, sans-serif | 20px | 400 | 20px | normal`
- `Fustat, sans-serif | 20px | 400 | 28px | -0.4px`
- `Fustat, sans-serif | 20px | 700 | 24px | -0.6px`
- `Fustat, sans-serif | 20px | 700 | 24px | -0.28px`
- `Fustat, sans-serif | 20px | 400 | 24px | normal`
- `Fustat, sans-serif | 21px | 700 | 26px | -0.42px`
- `Fustat, sans-serif | 22px | 700 | 24.42px | -0.88px`
- `Fustat, sans-serif | 22px | 700 | 24.42px | -0.44px`
- `Fustat, sans-serif | 22px | 400 | 44px | 2px`
- `Fustat, sans-serif | 22px | 700 | 24px | -0.44px`
- `Fustat, sans-serif | 22px | 700 | 24px | -0.66px`
- `Fustat, sans-serif | 22px | 400 | 22px | -0.32px`
- `Fustat, sans-serif | 22px | 400 | 22px | -0.28px`
- `Fustat, sans-serif | 24px | 800 | 24px | -0.32px`
- `Fustat, sans-serif | 24px | 800 | 24px | -0.28px`
- `Fustat, sans-serif | 24px | 700 | 30px | -0.48px`
- `Fustat, sans-serif | 24px | 700 | 24px | -0.32px`
- `Fustat, sans-serif | 24px | 700 | 28px | -0.48px`
- `Fustat, sans-serif | 24px | 700 | 25.992px | -0.96px`
- `Fustat, sans-serif | 25px | 700 | 27.75px | -1px`
- `Fustat, sans-serif | 26px | 400 | 24px | normal`
- `Fustat, sans-serif | 26px | 700 | 24px | -0.78px`
- `Fustat, sans-serif | 28px | 400 | 28px | normal`
- `Fustat, sans-serif | 28px | 700 | 30.324px | -1.12px`
- `Fustat, sans-serif | 28px | 700 | 28.924px | -1.12px`
- `Fustat, sans-serif | 28px | 700 | 31.08px | -1.12px`
- `Fustat, sans-serif | 28px | 700 | 30.8px | -1.12px`
- `Fustat, sans-serif | 30px | 700 | 35.4px | -0.9px`
- `Fustat, sans-serif | 31.2px | 700 | 34.944px | -1.248px`
- `Fustat, sans-serif | 32px | 700 | 40px | -0.96px`
- `Fustat, sans-serif | 32px | 700 | 35.84px | -0.96px`
- `Fustat, sans-serif | 33px | 700 | 35.739px | -1.32px`
- `Fustat, sans-serif | 34px | 700 | 36.822px | -1.36px`
- `Fustat, sans-serif | 34px | 700 | 39.1px | -1.36px`
- `Fustat, sans-serif | 34px | 700 | 38.08px | -1.02px`
- `Fustat, sans-serif | 34px | 700 | 38.08px | -1.36px`
- `Fustat, sans-serif | 34px | 700 | 24px | -1.02px`
- `Fustat, sans-serif | 36px | 700 | 38.988px | -1.44px`
- `Fustat, sans-serif | 36px | 700 | 41.4px | -1.44px`
- `Fustat, sans-serif | 36px | 700 | 37.188px | -1.44px`
- `Fustat, sans-serif | 36px | 700 | 39.96px | -1.44px`
- `Fustat, sans-serif | 36px | 700 | 39.6px | -1.44px`
- `Fustat, sans-serif | 37.44px | 700 | 44.1792px | -1.1232px`
- `Fustat, sans-serif | 40px | 700 | 44.8px | -1.6px`
- `Fustat, sans-serif | 40px | 700 | 38px | -2px`
- `Fustat, sans-serif | 40px | 700 | 47.2px | -1.2px`
- `Fustat, sans-serif | 40px | 700 | 42px | -1.2px`
- `Fustat, sans-serif | 40px | 700 | 41.32px | -1.6px`
- `Fustat, sans-serif | 40px | 700 | 44px | -1.6px`
- `Fustat, sans-serif | 40px | 800 | 40px | -2px`
- `Fustat, sans-serif | 46px | 800 | 43.7px | -2.3px`
- `Fustat, sans-serif | 48px | 700 | 51.984px | -1.92px`
- `Fustat, sans-serif | 48px | 700 | 55.2px | -1.92px`
- `Fustat, sans-serif | 48px | 700 | 53.76px | -1.44px`
- `Fustat, sans-serif | 52px | 700 | 58.24px | -2.08px`
- `Fustat, sans-serif | 52px | 700 | 56px | -2.08px`
- `Fustat, sans-serif | 54px | 700 | 60.48px | -2.16px`
- `Fustat, sans-serif | 54px | 700 | 55.782px | -2.16px`
- `Fustat, sans-serif | 56px | 700 | 53.2px | -2.8px`
- `Fustat, sans-serif | 58px | 800 | 58px | -2.9px`
- `Fustat, sans-serif | 60px | 700 | 61.98px | -2.4px`
- `Fustat, sans-serif | 64px | 800 | 60.8px | -3.2px`
- `Fustat, sans-serif | 64px | 700 | 67.2px | -1.92px`
- `Times | 16px | 400 | normal | normal`

## Border radii (21)

- `10px`
- `12px`
- `14px`
- `15px`
- `16px`
- `18px`
- `20px`
- `22px`
- `24px`
- `28px`
- `30px`
- `3px`
- `40px`
- `50%`
- `50px`
- `5px`
- `6px`
- `7px`
- `8px`
- `999px`
- `99px`

## Box shadows (35)

- `rgba(0, 0, 0, 0.03) 0px 2px 10px 0px`
- `rgba(0, 0, 0, 0.05) 0px 8px 28px 0px`
- `rgba(0, 0, 0, 0.067) 0px 4px 10px 0px`
- `rgba(0, 0, 0, 0.133) 0px 7px 25px 0px`
- `rgba(0, 0, 0, 0.133) 0px 8px 25px 0px`
- `rgba(0, 0, 0, 0.35) 0px 24px 80px 0px`
- `rgba(255, 102, 42, 0.12) 0px 10px 24px 0px`
- `rgba(30, 30, 30, 0.04) 0px 8px 20px 0px`
- `rgba(30, 30, 30, 0.05) 0px 10px 28px 0px`
- `rgba(30, 30, 30, 0.05) 0px 12px 30px 0px`
- `rgba(30, 30, 30, 0.06) 0px 10px 24px 0px`
- `rgba(30, 30, 30, 0.06) 0px 14px 34px 0px`
- `rgba(30, 30, 30, 0.06) 0px 24px 60px 0px`
- `rgba(30, 30, 30, 0.06) 0px 6px 18px 0px`
- `rgba(30, 30, 30, 0.07) 0px 10px 30px 0px`
- `rgba(30, 30, 30, 0.07) 0px 16px 40px 0px`
- `rgba(30, 30, 30, 0.08) 0px 12px 30px 0px`
- `rgba(30, 30, 30, 0.08) 0px 18px 40px 0px`
- `rgba(30, 30, 30, 0.08) 0px 24px 60px 0px`
- `rgba(30, 30, 30, 0.08) 0px 8px 22px 0px`
- `rgba(30, 30, 30, 0.1) 0px 12px 30px 0px`
- `rgba(30, 30, 30, 0.12) 0px 24px 50px 0px, rgba(30, 30, 30, 0.04) 0px 0px 0px 1px`
- `rgba(30, 30, 30, 0.12) 0px 4px 12px 0px`
- `rgba(30, 30, 30, 0.12) 0px 6px 16px 0px`
- `rgba(30, 30, 30, 0.12) 0px 8px 18px 0px`
- `rgba(30, 30, 30, 0.14) 0px 12px 28px 0px`
- `rgba(30, 30, 30, 0.14) 0px 16px 40px 0px`
- `rgba(30, 30, 30, 0.14) 0px 4px 12px 0px`
- `rgba(30, 30, 30, 0.15) 20px 0px 40px 0px`
- `rgba(30, 30, 30, 0.16) -14px 8px 30px 0px`
- `rgba(30, 30, 30, 0.16) 0px 8px 20px 0px`
- `rgba(30, 30, 30, 0.2) 0px 14px 28px 0px`
- `rgba(30, 30, 30, 0.2) 0px 28px 70px 0px`
- `rgba(30, 30, 30, 0.35) 0px 28px 60px -24px`
- `rgba(30, 30, 30, 0.4) 0px 12px 30px -20px, rgba(30, 30, 30, 0.04) 0px 2px 6px 0px`

## Major-block spacing and geometry

For every `header`, direct `main > section`, `footer`, `form`, `article`, `.section`, `.hero`, `.nav-pill`, and class containing `card`, the baseline records: margin (all sides), padding (all sides), measured width/height, border radii, box shadow, display, and position. See each capture’s `design.majorBlocks` in `computed-styles.json`. This is the canonical spacing source and must be diffed after every stage.

## Computed transitions (26)

Format: `property | duration | timing-function | delay`.

- `background, border-color, transform | 0.2s, 0.2s, 0.2s | ease, ease, ease | 0s, 0s, 0s`
- `background, color | 0.22s, 0.22s | ease, ease | 0s, 0s`
- `background, color, border-color | 0.2s, 0.2s, 0.2s | ease, ease, ease | 0s, 0s, 0s`
- `background, padding | 0.2s, 0.2s | ease, ease | 0s, 0s`
- `background, transform | 0.2s, 0.2s | ease, ease | 0s, 0s`
- `border-color, box-shadow, transform | 0.2s, 0.2s, 0.2s | ease, ease, ease | 0s, 0s, 0s`
- `border-color, color, background | 0.2s, 0.2s, 0.2s | ease, ease, ease | 0s, 0s, 0s`
- `box-shadow | 0.2s | ease | 0s`
- `color | 0.28s | ease-out | 0s`
- `color | 0.3s | ease | 0s`
- `grid-template-rows | 0.45s | cubic-bezier(0.4, 0, 0.2, 1) | 0s`
- `opacity | 0.35s | ease | 0.1s`
- `opacity, transform | 0.2s, 0.2s | ease, ease | 0s, 0s`
- `opacity, transform, visibility | 0.2s, 0.3s, 0.3s | ease, cubic-bezier(0.2, 0.8, 0.25, 1), ease | 0s, 0s, 0s`
- `opacity, transform, visibility | 0.5s, 0.5s, 0s | cubic-bezier(0.22, 1, 0.36, 1), cubic-bezier(0.22, 1, 0.36, 1), linear | 0s, 0s, 0.5s`
- `opacity, transform, visibility | 0.5s, 0.5s, 0s | cubic-bezier(0.22, 1, 0.36, 1), cubic-bezier(0.22, 1, 0.36, 1), linear | 0s, 0s, 0s`
- `transform | 0.25s | ease | 0s`
- `transform | 0.28s | ease | 0s`
- `transform | 0.2s | ease | 0s`
- `transform | 0.35s | ease | 0s`
- `transform | 0.3s | ease | 0s`
- `transform | 0.45s | ease | 0s`
- `transform | 0.8s | cubic-bezier(0.22, 1, 0.36, 1) | 0s`
- `transform, box-shadow | 0.25s, 0.25s | ease, ease | 0s, 0s`
- `transform, box-shadow | 0.2s, 0.2s | ease, ease | 0s, 0s`
- `transform, opacity | 0.28s, 0.2s | cubic-bezier(0.2, 0.8, 0.25, 1), ease | 0s, 0s`

## Computed animations (10)

Format: `name | duration | timing-function | delay | iteration-count | direction | fill-mode`.

- `authFloat | 4.5s | ease-in-out | 0s | infinite | normal | none`
- `authZoomIn | 0.35s | ease | 0s | 1 | normal | both`
- `authZoomIn | 0.75s | cubic-bezier(0.22, 1, 0.36, 1) | 0.08s | 1 | normal | both`
- `authZoomIn | 0.7s | cubic-bezier(0.22, 1, 0.36, 1) | 0s | 1 | normal | both`
- `greetings-left | 34s | linear | 0s | infinite | normal | none`
- `greetings-right | 34s | linear | 0s | infinite | normal | none`
- `marquee | 22s | linear | 0s | infinite | normal | none`
- `reelsMarquee | 40s | linear | 0s | infinite | normal | none`
- `reelsMarquee | 55s | linear | 0s | infinite | normal | none`
- `troyBlink | 1.6s | ease-in-out | 0s | infinite | normal | none`

## Keyframes (10)

- `authFloat`
- `authSpark`
- `authZoomIn`
- `greetings-left`
- `greetings-right`
- `marquee`
- `reelsMarquee`
- `troyBlink`
- `troyDot`
- `troyOpen`

Full keyframe percentages and declarations are preserved in `animations.json`.

## Stage-by-stage visual verification protocol

1. Build and serve the candidate stage using production-equivalent URLs.
2. Re-run the same 51-page × 3-viewport capture matrix with identical Chromium settings.
3. Pixel-diff each candidate PNG against its matching baseline PNG.
4. Fail the stage if any page exceeds 1% changed pixels.
5. For failures, report page, viewport, changed-pixel percentage, bounding box, selector, and before/after computed values.
6. For animation refactors, retain exact duration/easing/delay and produce same-speed before/after recordings before acceptance.
7. Do not approve or deploy the next stage until the owner accepts every visual exception.

## Known baseline caveats

- Live third-party content (Google sign-in, Instagram embeds, analytics) may vary independently. Pixel tests should mask only those exact third-party frames, never surrounding Syncpedia UI.
- Root `login.html`, `signup.html`, and `dashboard.html` are redirect pages; their final destinations are recorded above.
- Admin dashboard content depends on session state; the anonymous production view is captured as the baseline. Authenticated states require a separate approved fixture capture before that UI is migrated.
- Screenshots pause animations to make pixel comparisons deterministic; animation timing itself is recorded separately.
