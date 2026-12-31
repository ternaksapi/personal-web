# Writing on kalkalkal.xyz

Articles live in `writes/<slug>.md`. The filename becomes `/writes/<slug>`.
Create a Markdown file with this front matter, then write below it:

```markdown
---
title: 'Something I keep thinking about'
date: '2026-11-01'
description: 'A short introduction for the writing index and link previews.'
tags: [technology, life]
---

Your opening paragraph.

## A section

More writing, with **bold text**, *italics*, links, lists, and code blocks.

![A descriptive caption](/writes/my-essay/photo.jpg)
```

Only `title` and `date` are required. Optional fields: `description`, `author`,
`subtitle`, `image` (for the index thumbnail and social preview), and `tags`.
Place images in `static/writes/<slug>/` and reference them as `/writes/<slug>/...`.
Write descriptive image alt text. HTML figures and captions are also supported.

Articles are sorted by date, rendered on the server, sanitized, and prerendered
at build time. Section links and reading time are generated automatically.
The website never requests Medium to display an article.

The initial ten articles and 44 illustrations were imported from the public
Medium feed. Their wording, publication dates, source links, figures, and code
examples are retained. The originals on Medium are unaffected.

`npm run writes:test` checks rendering, sanitization, and local image references.
`npm run writes:import` imports new posts still available in the Medium RSS feed
(usually only the latest ten). It downloads illustrations and skips existing
Markdown files, preserving local edits. No Medium account is needed for new posts.
