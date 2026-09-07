# Stacked Lower Sections Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stack headings above content for Publications and every following homepage section.

**Architecture:** Add a shared semantic class to the four target sections and one focused CSS rule that converts their existing grid to a single column. Preserve the existing two-column behavior for Bio and Research.

**Tech Stack:** HTML5, CSS3 Grid

---

### Task 1: Stack the lower homepage sections

**Files:**
- Modify: `index.html`
- Modify: `styles.css`

- [x] **Step 1: Run markup/style assertions and confirm the stacked layout is absent**
- [x] **Step 2: Add `stacked-section` to Publications, Projects, Students, and Teaching**
- [x] **Step 3: Define the single-column grid and vertical gap in CSS**
- [x] **Step 4: Verify assertions and inspect the focused diff**
- [x] **Step 5: Render desktop and mobile layouts and confirm the four target sections stack**
