---
title: >-
  My Gym Stores Their Data on an Unsecured URL, So I Scraped It And Automated a
  Dashboard Because I Was Too Lazy To Maintain a Spreadsheet
date: '2026-04-16'
description: >-
  Every few weeks, I step on a bioelectrical impedance analysis machine at my
  gym. It sends a small electrical current through my body, measures how it
  travels through fat and muscle, and spit…
image: >-
  /writes/i-reverse-engineered-my-gyms-body-scanner-because-i-didn-t-want-to-carry-paper-and-maintain-a/04b33a0cb4274362.png
tags:
  - gym
  - llm
  - automation
  - weight-loss
---
<figure><img alt="" src="/writes/i-reverse-engineered-my-gyms-body-scanner-because-i-didn-t-want-to-carry-paper-and-maintain-a/04b33a0cb4274362.png" loading="lazy" decoding="async"></figure>

Every few weeks, I step on a bioelectrical impedance analysis machine at my gym. It sends a small electrical current through my body, measures how it travels through fat and muscle, and spits out a detailed breakdown: body fat percentage, muscle mass, visceral fat index, water content, segment-by-segment readings for my arms, legs, and trunk.

<figure><img alt="" src="/writes/i-reverse-engineered-my-gyms-body-scanner-because-i-didn-t-want-to-carry-paper-and-maintain-a/a823e6add4c10769.jpg" loading="lazy" decoding="async"><figcaption>Bioelectrical Impedance Analysis&nbsp;Machine</figcaption></figure>

It’s genuinely useful data. The kind of data people pay for at dedicated body composition clinics.

The gym gives me a printed receipt.

<figure><img alt="" src="/writes/i-reverse-engineered-my-gyms-body-scanner-because-i-didn-t-want-to-carry-paper-and-maintain-a/960a0e9317618989.jpg" loading="lazy" decoding="async"><figcaption><a href="https://preventcancer.org/article/paper-receipts-cancer-study/">Pile of (potentially) Carcinogenic Paper</a></figcaption></figure>

That’s it. A small curl of thermal paper with my numbers on it, the kind that fades if you leave it too long. If I want to track my progress over weeks and months (which is the entire point of measuring yourself repeatedly). I have exactly two obvious options: carry every receipt home and transcribe the numbers into a spreadsheet, or just accept that I’ll never have a real picture of how my body is changing. Manually keying in twelve fields of data per session, then building my own charts, then keeping that spreadsheet alive, it’s not hard, it’s just tedious enough that I kept putting it off until I forgot entirely.

### **The QR Code I Almost Ignored**

One day, almost by accident, I noticed a QR code printed at the bottom of the receipt. I’d seen it before but never thought much of it. I assumed it was a support link or a promotional page for the machine’s manufacturer.

I scanned it. It opened an image. A clean, high-resolution version of my full body composition report. A JPG, hosted at a URL that looked roughly like this:

> http://www.<name>.com/{device\_id}/{timestamp}.jpg

The first segment was what I assume is the machine’s serial number. The second was a timestamp , the exact date and time of my scan, formatted down to the second.

Opened it in an incognito session, no token. No session cookie. No authentication whatsoever. I scanned a weighing session from a different. Then I tried one more. The pattern held.

At that point, the project basically designed itself in my head. The plan was straightforward in concept:

1.  poll the timestamp-based URLs around my scan time,
2.  fetch the image,
3.  send it to an LLM vision API to extract the numbers,
4.  validate the output,
5.  and store it.

A Telegram bot would be the interface, one message after each gym session, and the dashboard updates. Simple enough on paper. The problems came in execution.

### What the Report Actually Contains

Since the data lives in an image rather than a structured format, the only practical way to extract it is to send the image to a multimodal LLM and prompt it to return structured JSON. But before getting into how that works, it’s worth understanding what the model is actually being asked to read, because the report is surprisingly dense.

<figure><img alt="" src="/writes/i-reverse-engineered-my-gyms-body-scanner-because-i-didn-t-want-to-carry-paper-and-maintain-a/c12f7c3b0b990d93.jpg" loading="lazy" decoding="async"></figure>

A single scan JPG contains:

-   Basic body composition: total body water, protein, mineral salt, fat mass, fat-free mass, weight
-   Body assessment markers: BMI, body fat percentage, waist-hip ratio, moisture ratio
-   Goal data: ideal weight, weight/fat/muscle control targets, basal metabolism
-   Segment breakdown: separate muscle and fat readings for left arm, right arm, trunk, left leg, right leg
-   Visceral fat index
-   Health assessment score and physical age estimate
-   Three rows of raw impedance measurements across five electrode positions
-   A body silhouette with a spectrum marker showing where the scan lands (from “Too thin” to “High obesity”)

That’s roughly 40 distinct numeric values packed into one image, along with checkboxes, bar charts, and a visual body diagram. Getting a multimodal model to extract all of that reliably (every field, every time) turned out to require more care than I expected.

## The Naive Assumption (That Immediately Failed)

My first instinct as a student studying Computer Science and have taken DSA classes is obvious: Brute force, iterate over every second in the window around my scan time, fetch each URL, and find the report.

I wrote a quick script. It fetched images. It returned HTTP 200 with Content-Type: image/jpeg for almost every timestamp.

The problem is that most of them weren’t real scans.

Here’s what the server actually returns for a timestamp with no corresponding scan

<figure><img alt="" src="/writes/i-reverse-engineered-my-gyms-body-scanner-because-i-didn-t-want-to-carry-paper-and-maintain-a/24bd04055dfe37d6.png" loading="lazy" decoding="async"></figure>

A tiny JPG rendering Chinese text 不存在 that translates to “does not exist.” A valid HTTP 200. A real JPEG. Just not my data

The server knows the image isn’t there, it even says so. It just doesn’t use a 404. So “HTTP 200 plus image/jpeg” was a completely useless signal for whether a real scan existed, and my naive script was happily passing these placeholder images to the parser and burning API calls on them.

## Building a Pipeline That Could Actually Be Trusted

The system I ended up building has several layers, each one earning the right to call the next.

### Preflight: Cheap Filtering Before Anything Expensive

Before sending an image to the parser, I run it through a set of cheap checks. The core of it looks like this:

```
javascriptfunction evaluateImageBuffer({ buffer, contentType, config }) {
  const issues = [];

  if (!contentType.startsWith("image/")) {
    issues.push(`content-type is not an image (${contentType || "missing"})`);
  }

  if (!isLikelyJpeg(buffer)) {
    issues.push("payload does not look like a JPEG");
  }

  if (buffer.length < config.imagePreflight.minBytes) {
    issues.push(`file is too small (${buffer.length} bytes)`);
  }

  const dimensions = parseJpegDimensions(buffer);
  if (!dimensions) {
    issues.push("could not read JPEG dimensions");
  } else if (dimensions.width !== config.imagePreflight.expectedWidth) {
    issues.push(`unexpected width ${dimensions.width}`);
  }

  const hash = sha256Hex(buffer);
  if (config.imagePreflight.knownBadHashes.includes(hash)) {
    issues.push("image hash matches a known bad placeholder");
  }

  return { ok: issues.length === 0, issues };
}
```

I sampled actual scan images and placeholder images and saw that there was a noticeable size difference between the two. So the byte-size check alone filters out most placeholders immediately, without reading dimensions or computing a hash. The known-bad hash list catches any that slip through.

This sounds straightforward, but it matters enormously. The parser call , which sends the image to a multimodal model, is the most expensive step in the pipeline. Filtering before that step means the parser only ever sees candidates that are almost certainly real.

### Parsing: Prompting for Structure

Once an image passes preflight, it goes to the parser. I use a two-attempt strategy: a strict prompt first, and a more permissive fallback if the first attempt fails validation.

The strict prompt provides the exact JSON schema and instructs the model not to echo placeholder values:

You are a data extraction assistant. Extract all values from this body composition scan report image and return ONLY a valid JSON object with no preamble or markdown. Do not echo placeholder values from the schema. Do not return literal strings like YYYY-MM-DD or HH:mm:ss. Read the image carefully and fill the schema with the actual scan values.

If that attempt produces output that fails validation, the fallback prompt drops the schema and just lists the required keys, giving the model more room to work. Most scans parse cleanly on the first attempt. The fallback exists for the cases where strict JSON mode causes problems.

### Validation: Not Trusting the Parser

Even when the image is real and the parser runs successfully, I don’t trust the output directly. Every result has to pass schema validation before it touches storage:

```
// date and time must be actual values, not schema placeholders
if (normalized.date === "YYYY-MM-DD") issues.push("date is still the schema placeholder");
if (!/^\d{4}-\d{2}-\d{2}$/.test(normalized.date)) issues.push("date must be YYYY-MM-DD");

// all numeric fields must be finite numbers
["weight_kg", "fat_kg", "muscle_kg", "pbf_percent", ...].forEach(key => {
  if (!isFiniteNumber(normalized[key])) issues.push(`${key} must be a finite number`);
});

// segment readings must all be present
["arm_l", "arm_r", "body", "leg_l", "leg_r"].forEach(segment => {
  if (!scan.part?.[segment]) issues.push(`part.${segment} is required`);
});

// impedance must have exactly 3 rows
if (!Array.isArray(scan.impedance) || scan.impedance.length !== 3) {
  issues.push("impedance must contain exactly 3 rows");
}

// catch the case where the parser echoed the template instead of reading the image
if (weight_kg === 0 && fat_kg === 0 && muscle_kg === 0 && pbf_percent === 0) {
  issues.push("parser appears to have echoed the schema template instead of extracting image data");
}
```

That last check (the all-zeros guard) catches a specific failure mode where the model returns the schema template unchanged. Without it, a zero-filled record would pass every individual field check and end up silently corrupting the stored history.

### The Flaky Retrieval Problem

One of the more frustrating bugs was this pattern: send a /scanned command, get not\_found. Send the exact same command thirty seconds later, and it works.

<figure><img alt="" src="/writes/i-reverse-engineered-my-gyms-body-scanner-because-i-didn-t-want-to-carry-paper-and-maintain-a/f56965ac6c732ebc.jpg" loading="lazy" decoding="async"></figure>

Once I added probe diagnostics, the cause became clear. The real scan image sometimes failed mid-body-read on the first fetch , a transient network error from the remote server. Meanwhile, nearby timestamps quietly returned their usual placeholder images. The system was treating that transient read failure the same as a genuine miss.

The fix is in the sync logic:

```
// first pass: probe all timestamps in range
for await (const candidate of poller.iterateImageCandidates(range, { stats: probeStats })) {
  const result = await processCandidate(candidate);
  if (result) return result;
}

// targeted retry: only re-probe timestamps that had transient body-read failures
const flakyTimestamps = probeStats.bodyReadFailedTimestamps;
if (flakyTimestamps.length > 0) {
  await status(`Initial pass hit ${flakyTimestamps.length} flaky timestamp(s). Retrying those serially...`);

  for await (const candidate of poller.iterateSpecificTimestamps(flakyTimestamps, { stats: retryStats })) {
    const result = await processCandidate(candidate);
    if (result) return result;
  }
}
```

Keep the first pass fast. Record only the timestamps that fail with transient body-read errors specifically. Retry only those before returning not\_found. This is much better than globally slowing down every timestamp probe with heavy retries , it keeps the happy path fast and only pays the retry cost when there's actually something worth retrying.

### Duplicate Safety

Once the pipeline worked, I started rerunning commands during testing. Without protection, the same scan would get saved multiple times. I use the canonicalized image URL as the uniqueness key, it’s stable, derived directly from the source, and requires no additional state to compute.

## On Automation: What’s Actually Achievable

At some point I wanted to make the whole thing fully automatic. No commands, no time ranges. Just: I scan, the dashboard updates.

That’s not possible here. The manufacturer’s server doesn’t publish webhooks. There’s no feed of new images. There’s no way for my system to know, on its own, that I just stepped on the machine.

<figure><img alt="" src="/writes/i-reverse-engineered-my-gyms-body-scanner-because-i-didn-t-want-to-carry-paper-and-maintain-a/8af2629ec1828f57.jpg" loading="lazy" decoding="async"></figure>

What I settled on is what I’d call **human-triggered, source-assisted automation**. I supply one small piece of context, usually just /scanned or /scanned yesterday 12:49 12:51 , and the system handles everything else: searching the timestamp window, rejecting placeholders, retrying flaky fetches, parsing the real image, validating and normalizing the output, storing the record, updating the dashboard.

The human is in the loop for exactly one reason: the source forces it. That’s not a design weakness. That’s just an honest boundary.

## The Dashboard

<figure><img alt="" src="/writes/i-reverse-engineered-my-gyms-body-scanner-because-i-didn-t-want-to-carry-paper-and-maintain-a/e30c7ce7ce1e4404.png" loading="lazy" decoding="async"></figure>

The dashboard is where the project becomes visible. But I want to be clear about something: the dashboard was never the hard part. Anyone can build charts once they have clean structured data. The hard part was building a pipeline trustworthy enough to produce that data in the first place.

<figure><img alt="" src="/writes/i-reverse-engineered-my-gyms-body-scanner-because-i-didn-t-want-to-carry-paper-and-maintain-a/d575893d04f70e2a.png" loading="lazy" decoding="async"></figure>

It tracks body fat, muscle mass, weight, visceral fat index, and water content over time, with trend lines for each. There’s a body recomposition view that plots fat and muscle on the same timeline so you can see them move relative to each other. A hydration sensitivity panel flags scans where water weight likely distorted the body fat reading, useful context that a raw number alone can’t give you. A goal simulator projects what weight I’d need to hit to reach a target body fat percentage, assuming fat-free mass stays constant.

<figure><img alt="" src="/writes/i-reverse-engineered-my-gyms-body-scanner-because-i-didn-t-want-to-carry-paper-and-maintain-a/eb0489c119a5a586.png" loading="lazy" decoding="async"></figure>

There’s also a Generated Insights section that produces narrative summaries from the current dataset. The main story right now: mild recomposition, fat down slightly, muscle roughly flat, weight nearly unchanged. Which means the scale is quietly understating the progress , exactly the kind of insight that makes tracking body composition instead of just weight worth doing.

<figure><img alt="" src="/writes/i-reverse-engineered-my-gyms-body-scanner-because-i-didn-t-want-to-carry-paper-and-maintain-a/7656813588ac35c9.png" loading="lazy" decoding="async"></figure>

None of that would exist if I was still transcribing thermal paper receipts.

## The Real Takeaway

This project started as a dashboard idea. But looking back, the dashboard is almost incidental. The actual engineering work was building a reliable path from an unreliable, unofficial, image-based source to validated structured data.

The gym machine is useful. The manufacturer gave it WiFi, a QR code, and a server somewhere that hosts the images. They just didn’t think too hard about what someone might do with that.

I did. (or maybe they did and they just didn’t care much about it)
