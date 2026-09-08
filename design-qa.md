# Design QA

- Source visual truth: `C:/Users/YJL/AppData/Local/Temp/codex-clipboard-048fc01f-5e7a-4c28-bec8-712ec3b3a83a.png`
- Source pixels: 797 × 133 at 1× density
- Implementation: `http://127.0.0.1:8765/#publications`
- Implementation evidence: Codex in-app browser captures from tabs 13, 14, 17, 18, and 21
- Viewports: desktop 1280 × 720; embedded mobile CSS viewport 390 × 844
- State: publication list at 2026 group; word cloud at rest, pointer-near, and pointer-leave

## Full-view comparison evidence

The source and desktop implementation were rendered together in one browser comparison view. Both use a horizontal publication row with a real image on the left and a larger title/content region on the right. The implementation intentionally retains the site's cream, teal, pink, and lavender visual system while matching the reference's dominant left-image/right-text proportion.

## Focused region evidence

- Desktop: the first three 2026 entries were inspected at readable scale. Long titles wrap without collision, image crops remain sharp, and DOI links remain inside the text region.
- Mobile: the implementation was rendered inside a 390 × 844 CSS viewport. Each row changes to image-above/text-below, with no clipped title or horizontal overflow.
- Motion: a real pointer event near the word cloud produced non-zero translation and scale values on nearby terms; moving the pointer outside removed all inline motion values and restored the resting layout.

## Required fidelity surfaces

- Fonts and typography: the existing Noto Serif SC and Inter hierarchy is preserved; titles, authors, venues, and DOI text have distinct readable weights and line heights.
- Spacing and layout rhythm: publication groups are separated by year headings; rows maintain consistent image proportions, padding, radii, and vertical gaps.
- Colors and visual tokens: pale teal publication surfaces and LinaBell-inspired teal, coral pink, lavender, and dark lavender remain consistent with the site.
- Image quality and asset fidelity: a 1536 × 1024 generated scientific illustration is used as the publication thumbnail and remains crisp at desktop and mobile display sizes.
- Copy and content: 14 supplied publications, four year headings, 14 DOI links, author lists, venue details, and supplied highlight marks are present.

## Findings

- No actionable P0, P1, or P2 issues remain.
- Direct-page console check returned no warnings or errors.

## Comparison history

- Pass 1: no P0/P1/P2 visual mismatch was found; no corrective visual iteration was required.

## Implementation checklist

- [x] Desktop left-image/right-content rows
- [x] Mobile stacked publication rows
- [x] DOI links and year grouping
- [x] Generated non-placeholder publication thumbnail
- [x] Pointer-near word motion and pointer-leave reset
- [x] Reduced-motion and fine-pointer guards
- [x] Automated tests and direct-browser console check

final result: passed
