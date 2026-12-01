# BedahSKD Remotion V2 — Product Requirements Document

**Version:** 1.0 · **Status:** Draft for technical review · **Date:** 29 November 2026

## Product vision

Build a reusable, data-driven educational Reels production system. New videos should be assembled from content configuration, approved templates, reusable scenes, and visualizers rather than video-specific hardcoded timelines.

## Problem

V1 uses six full-frame PNG scenes in a single Remotion composition. Timeline, scene visuals, narration mix, and captions are coupled or managed separately. There is no structured content contract, reusable scene registry, automated validation, or complete export pipeline.

## Target users

- Content producer: supplies questions, explanations, copy, and assets.
- Video producer: previews, adjusts, and reviews visual/audio output.
- Developer or coding agent: maintains reusable production systems.
- Product owner: approves educational accuracy, brand, CTA, and publication readiness.

## Objectives

1. Data-driven content rendering.
2. Reusable video templates and scene components.
3. Dynamic frame-based timeline.
4. Educational visualizer library.
5. Centralized BedahSKD design system.
6. Configurable motion graphics.
7. Independent audio and caption tracks.
8. Automated validation, rendering, and export.
9. Reproducible project setup.

## MVP scope

- Templates: Question Breakdown and Concept Explainer.
- Scenes: Hook, Question, Options, Explanation, Answer Reveal, CTA, Concept, Example, Key Takeaway.
- Visualizers: Number Sequence, Arithmetic, Step-by-Step, Comparison, Table, Diagram.
- Content schema and registry.
- Timeline and transition engine.
- Brand and motion systems.
- Multi-track audio and sentence-level captions.
- MP4, thumbnail, SRT, social caption, render manifest, and QA report.

## Out of scope

AI question generation, AI scriptwriting, AI voice generation, generative image/video, automatic social publishing, analytics dashboard, collaborative web editor, and cloud rendering orchestration.

## User workflow

Prepare content → select template → configure scenes and assets → validate → preview → editorial and technical QC → render → export package → product-owner approval.

## Success criteria

- Three different content examples use one rendering engine.
- New content requires no modification to reusable scene source.
- Invalid content and missing assets are detected before rendering.
- Timeline duration and transition overlap are calculated automatically.
- Audio and captions are independently configurable.
- Complete delivery package is generated.
- Original V1 identity and educational logic remain available as migration references.

## Release acceptance

V2 is production-ready only after dependencies are locked, TypeScript and automated tests pass, Remotion Studio opens, three pilot videos render successfully, media QC passes, and the product owner approves content and brand output.

## Editorial safeguards

All migrated and sample content is draft until reviewed. Structural validation does not establish academic correctness. CTA claims, URLs, social handles, and product capabilities must be confirmed before publication.
