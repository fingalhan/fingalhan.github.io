# Profile and Contact Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the homepage profile, research, and contact placeholders with the approved Chinese content and email link.

**Architecture:** Make three content-only edits inside the existing `#bio` section of `index.html`. Preserve every other file, section, class, and layout rule.

**Tech Stack:** Static HTML5

---

### Task 1: Update profile content

**Files:**
- Modify: `index.html`

- [x] **Step 1: Run a content assertion and confirm it fails because the approved content is absent**
- [x] **Step 2: Replace the bio placeholder with the exact approved Chinese biography**
- [x] **Step 3: Replace the `Research` placeholder with the exact approved research list**
- [x] **Step 4: Replace the `Contact` placeholder with a `mailto:wanghan@bjfu.edu.cn` link**
- [x] **Step 5: Re-run the content assertion and confirm it passes**
- [x] **Step 6: Inspect the focused Git diff and confirm no unrelated content or style changed**
