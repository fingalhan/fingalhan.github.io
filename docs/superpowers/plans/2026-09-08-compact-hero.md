# Compact Hero Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the approved B layout so the homepage Hero is visibly shorter while preserving its visual hierarchy and responsive behavior.

**Architecture:** Change only Hero-related declarations in `styles.css`. Use the existing desktop rules and two existing responsive breakpoints; do not change markup, content, colors, or unrelated sections.

**Tech Stack:** CSS3 responsive layout

---

### Task 1: Compress the Hero layout

**Files:**
- Modify: `styles.css`

- [x] **Step 1: Run CSS value assertions and confirm the new compact values are absent**
- [x] **Step 2: Reduce desktop Hero height, gap, and vertical padding**
- [x] **Step 3: Reduce heading, copy, action, portrait, and decorative-image dimensions**
- [x] **Step 4: Add balanced compact dimensions at the 860px and 520px breakpoints**
- [x] **Step 5: Run CSS assertions and syntax/diff checks**
- [x] **Step 6: Render desktop and mobile views and check for overlap or overflow**
