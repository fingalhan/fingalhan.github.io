# Student Groups Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove Projects and turn Students into an image-led, four-category vertical member section.

**Architecture:** Move the existing image-strip markup into the Students section, replace its overlay placeholder with a semantic single-column category list, and remove the Projects navigation and section. Add focused CSS for the category rows only.

**Tech Stack:** HTML5, CSS3

---

### Task 1: Restructure Projects and Students

**Files:**
- Modify: `index.html`
- Modify: `styles.css`

- [x] **Step 1: Run assertions and confirm the requested structure is absent**
- [x] **Step 2: Remove the Projects navigation item and section**
- [x] **Step 3: Move the existing image strip into Students**
- [x] **Step 4: Add the four ordered student categories with placeholders**
- [x] **Step 5: Add single-column category styling and remove obsolete overlay styling**
- [x] **Step 6: Verify structure, order, unique image usage, and focused diff**
- [x] **Step 7: Render desktop and mobile layouts**
