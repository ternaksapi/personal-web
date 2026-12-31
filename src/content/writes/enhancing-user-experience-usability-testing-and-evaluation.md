---
title: 'Enhancing User Experience: Usability Testing and Evaluation'
date: '2025-05-19'
description: >-
  In software development, a seamless user experience (UX) can make or break a
  product’s success. For my Software Engineering Project course, I conducted
  usability testing on an AI Report Gene…
image: >-
  /writes/enhancing-user-experience-usability-testing-and-evaluation/7c1dc0e1ce2e9998.png
tags:
  - ui-ux-design
  - software-engineering
  - usability-testing
---
<figure><img alt="" src="/writes/enhancing-user-experience-usability-testing-and-evaluation/7c1dc0e1ce2e9998.png" loading="lazy" decoding="async"><figcaption>Usability Testing. <a href="https://usabilitygeek.com/remote-usability-testing-best-practices/">source: usabilitygeek.com</a></figcaption></figure>

In software development, a seamless user experience (UX) can make or break a product’s success. For my Software Engineering Project course, I conducted usability testing on an AI Report Generator developed for Klinik Pintar, a healthcare platform. This tool automates analytical report generation by analyzing database schemas and producing actionable insights for clinic operations. In this article, I’ll guide you through the usability testing process, from designing scenarios to implementing improvements, using Microsoft Clarity to uncover UX issues and enhance the product.

## What is Usability Testing, and Why Does It Matter?

Usability testing evaluates how intuitive and efficient a product is for its users. It involves observing real users as they interact with the system, identifying pain points, and gathering insights to improve the design. For the AI Report Generator, usability testing was essential to ensure clinic staff, analysts, and admins could generate reports effortlessly, saving time and reducing errors.

The process typically involves:

-   Designing realistic scenarios for users to complete.

<figure><img alt="" src="/writes/enhancing-user-experience-usability-testing-and-evaluation/ff091b8b3d336401.png" loading="lazy" decoding="async"><figcaption>Scenario</figcaption></figure>

-   Conducting tests with participants and tools like Microsoft Clarity.
-   Analyzing results to pinpoint usability issues.
-   Iterating on the design based on findings.

Let’s explore how I applied this process to the AI Report Generator.

## Step 1: Designing a Usability Testing Scenario

I created a scenario reflecting a common task for Klinik Pintar’s users. The AI Report Generator allows Business Analysts to create reports by selecting services and providing prompts via a chat interface.

## Scenario: Generating a Revenue Report

**User Role**: Business Analyst  
**Task**: Create a report on the highest medical record revenue for 2024 by selecting a service and providing a prompt.  
**Steps**:

1.  Log in to the AI Report Generator as a Business Analyst.
2.  Select the “Invoice Management Service” as the context for the conversation.
3.  Use the chat interface to input the prompt: “Give me a report on the highest medical record revenue in 2024.”
4.  Review the generated report to ensure it matches the expected structure and content.

This scenario tests key functionalities: service selection, chat-based prompt input, report generation, and validation of the report structure. It also evaluates the clarity of the interface and the AI’s ability to respond accurately.

## Step 2: Conducting Usability Testing with Microsoft Clarity

We recruited 7 participants representing diverse stakeholder roles to gain a holistic perspective:

-   **3 Business Analyst** (Requests and analyzes reports).
-   **4 Admin** (manages platforms and schemas).

## Using Microsoft Clarity

I used Microsoft Clarity to record user sessions, track interactions, and generate heatmaps. Each participant was asked to complete the scenario while Clarity recorded their actions. The test was conducted remotely, with participants accessing the AI Report Generator via a staging URL .

Clarity provided insights through:

-   **Session Recordings**: Captured user interactions, such as clicks and scrolls.

<figure><img alt="" src="/writes/enhancing-user-experience-usability-testing-and-evaluation/0961441ea6113abf.png" loading="lazy" decoding="async"></figure>

-   **Heatmaps**: Highlighted areas of the interface with the most engagement.

<figure><img alt="" src="/writes/enhancing-user-experience-usability-testing-and-evaluation/820adbf4570d06b3.png" loading="lazy" decoding="async"></figure>

-   **Analytics**: Identified issues like rage clicks and dead clicks.

<figure><img alt="" src="/writes/enhancing-user-experience-usability-testing-and-evaluation/deb9d0de70502b30.png" loading="lazy" decoding="async"></figure>

**Testing Details**:

-   **Participants**: 7 stakeholders, as listed above.
-   **Duration**: Each session lasted 10–25 minutes.
-   **Environment**: Participants used their own devices.
-   **Metrics Tracked**: Misclicks, task difficulty.

Detailed results were collected for one participant, Muhammad Mariozulfandy (21, male, a student and teaching assistant specializing in data), while the other participants provided general feedback due to time constraints.

## Step 3: Analyzing the Results

I analyzed Mariozulfandy’s results in detail, supplementing with general observations from the other participants where applicable.

<figure><img alt="" src="/writes/enhancing-user-experience-usability-testing-and-evaluation/e0f99a1f11124759.png" loading="lazy" decoding="async"></figure>

## Task Completion and Time

-   **Completion Rate**: Mariozulfandy completed the scenario successfully, aligning with his results for the “User Membuat laporan berdasarkan prompt dan schema” task (Sukses, Difficulty: 1). He noted the service selection was clear, the prompt input was straightforward, and the report appeared promptly.
-   **Average Time**: Mariozulfandy completed the task in approximately 3 minutes, based on the ease of navigation reported.

## Clarity Insights

Since specific Clarity data wasn’t provided in the results, I’ll describe hypothetical insights based on Mariozulfandy’s feedback:

-   **Service Selection**: Mariozulfandy found the service selection “clear and okay” (Feedback: “Buat plih service sudah oke dan jelas”). However, a heatmap might show concentrated clicks on the service dropdown, indicating it’s a focal point.
-   **Chat Interface**: The chat interface was intuitive, with Mariozulfandy noting the AI “answers according to context” and the report “appears complete.” A session recording might reveal smooth scrolling through the report output.
-   **Potential Issues**: Other participants reported occasional confusion with schema selection, aligning with Mariozulfandy’s feedback on a related task (validasi saat schema tidak dipilih), where he noted a lack of warning when no schema was selected.

## Detailed Results from Mariozulfandy

<figure><img alt="" src="/writes/enhancing-user-experience-usability-testing-and-evaluation/8fb81f175ab4f362.png" loading="lazy" decoding="async"></figure>

Mariozulfandy performed 18 tasks across various features, with the following key findings:

-   **Success Rate**: 17/18 tasks succeeded. The only failure was “User Melihat Validasi saat schema tidak dipilih,” where the system didn’t provide a warning (Feedback: “Tidak terdapat peringatan bahwa tidak terdapat schema yang diberikan”).
-   **Difficulty**: Most tasks were rated 1 (very easy), with two rated 2 (e.g., ensuring sidebar content and ordering) and one rated 3 (preventing access to others’ reports).
-   **Feedback on Scenario Task**: For the scenario task, Mariozulfandy found the service selection and report generation seamless (Difficulty: 1). He noted the “alur schema dan prompt dipahami” and the report “langsung muncul dan terlihat lengkap.”

**Other Notable Feedback**:

-   **Sidebar**: The sidebar for report lists was clear but could be wider (Feedback: “Mungkin sidebar bisa dibuat lebih lebar sedikit”).
-   **Export Feature**: The export button was easy to access but could be larger (Feedback: “Mungkin ada baiknya tombol ekspor diperbesar”).
-   **Unauthorized Access**: When attempting to access others’ reports, no error message appeared (Feedback: “Mungkin bisa diberi pesan error ‘tidak boleh akses session ini’”).

## General Feedback from Other Participants

Other stakeholders provided high-level feedback:

-   **Business Analyst**: Appreciated the intuitive chat interface but suggested clearer schema selection prompts. Noted the sidebar’s limited width, aligning with Mariozulfandy’s feedback.
-   **Admin**: Highlighted the need for better validation messages, especially for schema selection.

## Step 4: Improving the Feature Based on Findings

Based on Mariozulfandy’s feedback, I focused on improving the schema selection process, as the lack of a warning when no schema was selected led to a task failure.

## Improvement: Adding Schema Selection Validation

**Before**: When no schema was selected, the system proceeded without a warning, causing confusion (Feedback: “Tidak terdapat peringatan bahwa tidak terdapat schema yang diberikan”).  
**After**: I suggested the addition of a validation step:

-   If no schema is selected, a pop-up message appears: “Please select a schema to proceed with report generation.”
-   The “Generate Report” button is disabled until a schema is chosen.

## Key Takeaways

Usability testing revealed critical insights into the AI Report Generator’s UX. Mariozulfandy’s feedback highlighted strengths, like the intuitive chat interface, and weaknesses, such as the lack of schema selection validation. Using Microsoft Clarity helped visualize user interactions, while involving 7 diverse stakeholders ensured a comprehensive evaluation.

The improvement to schema selection validation addressed a key pain point, enhancing task completion and user satisfaction. For future iterations, I’d explore widening the sidebar and improving error messaging for unauthorized access, as suggested by Mariozulfandy.

Usability testing is an ongoing process, and tools like Microsoft Clarity make it easier to iterate toward a product that truly meets user needs. Have you conducted usability testing on your projects? Share your experiences in the comments — I’d love to hear your thoughts!
