---
title: Comprehensive Platform Monitoring for AI Applications
date: '2025-05-19'
description: >-
  Building modern web applications comes with a critical responsibility:
  ensuring they perform well and remain reliable in production. When your
  application involves AI services, this becomes …
image: >-
  /writes/comprehensive-platform-monitoring-for-ai-applications/c3fa0b264defca38.jpg
tags: []
---
<figure><img alt="" src="/writes/comprehensive-platform-monitoring-for-ai-applications/c3fa0b264defca38.jpg" loading="lazy" decoding="async"><figcaption>Monitoring. <a href="https://www.softactivity.com/ideas/implementing-an-effective-productivity-monitoring-system/">source: softactivity.com</a></figcaption></figure>

Building modern web applications comes with a critical responsibility: ensuring they perform well and remain reliable in production. When your application involves AI services, this becomes even more important — and complex.

In this article, I’ll share how our team implemented a comprehensive monitoring strategy for our AI Report Generator platform, combining performance metrics, error tracking, and custom monitoring for AI-specific functionality. I’ll walk through our approach using Prometheus, Grafana, and Sentry, along with the challenges we faced and lessons we learned.

## The Monitoring Challenge

Our AI Report Generator is a Next.js application that enables business analysts to generate reports by interacting with various AI models via chat interfaces. The application has several components that required monitoring:

-   API endpoints for chat, sessions, and report generation
-   Multiple AI service providers with different performance characteristics
-   User session management
-   Service selection and customization features

For a platform like this, standard application metrics weren’t enough. We needed visibility into:

1.  AI model response times and token usage
2.  Service selection patterns
3.  API performance metrics
4.  Error tracking with context about user actions and AI interactions

## Our Monitoring Stack

After evaluating several options, we implemented a three-part monitoring stack:

1.  **Prometheus**: For collecting and storing time-series metrics data
2.  **Grafana**: For visualizing metrics and creating dashboards
3.  **Sentry**: For error tracking, alerting, and performance monitoring

Let’s dive into each component of our implementation.

## Setting Up Prometheus for Custom AI Metrics

Prometheus serves as the foundation of our metrics collection. We set up a dedicated endpoint to expose metrics:

```
// app/(backend)/api/metrics/route.ts
export async function GET() {
  const metrics = await getMetrics();
  return new Response(metrics, {
    headers: { 'Content-Type': metricsContentType },
  });
}
```

The real power came from defining custom metrics that captured AI-specific data:

```
// app/(backend)/utils/metrics.ts
// AI-specific metrics
const aiResponseTime = new Histogram({
  name: 'ai_response_time_seconds',
  help: 'Time taken for AI to generate responses',
  labelNames: ['model', 'provider'],
  buckets: [0.1, 0.5, 1, 2, 5, 10, 30],
  registers: [register],
});

const tokenUsage = new Counter({
  name: 'token_usage_total',
  help: 'Total tokens used by AI models',
  labelNames: ['model', 'type'],
  registers: [register],
});

// Service usage metrics
const serviceSelectionCounter = new Counter({
  name: 'service_selection_total',
  help: 'How often each service is selected',
  labelNames: ['service_id', 'service_name'],
  registers: [register],
});
```

These metrics allowed us to track how our AI models were performing and how they were being used.

## Implementing Metrics in the Application Code

The most crucial part was instrumenting our chat API endpoint, where all the AI interaction happens:

```
// app/(backend)/api/chat/route.ts
export async function POST(req: Request) {
  // Start response time tracking
  const endTimer = apiResponseDuration.startTimer({ route, method });
  
  try {
    // ...existing code...
    
    // Track AI response time
    const aiResponseTimer = aiResponseTime.startTimer({ 
      model: provider.getModelName(), 
      provider: model 
    });
    
    // Generate AI response
    const result = await provider.generateResponse(enhancedMessages);
    
    // End timer
    aiResponseTimer();
    
    // Track token usage
    if (result.usage) {
      const { promptTokens, completionTokens } = result.usage;
      tokenUsage.inc({ model: provider.getModelName(), type: 'prompt' }, promptTokens);
      tokenUsage.inc({ model: provider.getModelName(), type: 'completion' }, completionTokens);
    }
    
    // ...rest of code...
  } catch (error) {
    // Error handling
  }
}
```

With these implementations, we could track:

-   How long AI models take to generate responses
-   How many tokens are being used (for cost monitoring)
-   Which endpoints are being called and their performance

## Visualizing Metrics with Grafana

<figure><img alt="" src="/writes/comprehensive-platform-monitoring-for-ai-applications/6532d21289442d7c.png" loading="lazy" decoding="async"></figure>

Once our metrics were flowing into Prometheus, we needed to visualize them effectively. We set up Grafana dashboards with panels specifically designed for our AI application:

1.  **AI Response Time Panel**: Shows the time taken for AI models to generate responses, broken down by model and provider
2.  **Token Usage Dashboard**: Tracks token consumption for prompts vs. completions
3.  **API Performance Panel**: Monitors response times for critical endpoints

<figure><img alt="" src="/writes/comprehensive-platform-monitoring-for-ai-applications/d9ae5e8b80491f12.png" loading="lazy" decoding="async"></figure>

Setting up the dashboard involved importing a base Next.js dashboard and then adding custom panels for our AI-specific metrics:

```
// AI Response Time Query
rate(ai_response_time_seconds_sum[5m]) / rate(ai_response_time_seconds_count[5m])

// Token Usage Query
sum by (type) (token_usage_total)

// API Performance Query
histogram_quantile(0.95, sum(rate(api_response_duration_seconds_bucket{route="/api/chat"}[5m])) by (le))
```

<figure><img alt="" src="/writes/comprehensive-platform-monitoring-for-ai-applications/af4906ad2b16a361.png" loading="lazy" decoding="async"></figure>

## Error Tracking and Alerts with Sentry

While metrics showed us how our application was performing, we needed robust error tracking to catch issues before they affected users. Let’s start with a simple example of how Sentry captures errors.

### Testing Sentry with a Sample Error Endpoint

Our application includes a test endpoint specifically designed to verify that Sentry is working correctly:

```
// app/(backend)/api/sentry-example-api/route.ts
export async function GET() {
  try {
    throw new Error('Sentry Example API Error');
  } catch (error) {
    // This error will be automatically captured by Sentry
    return new Response('Error thrown and captured by Sentry!', { status: 500 });
  }
}
```

When this endpoint is accessed at /api/sentry-example-api, it deliberately throws an error, which Sentry captures and sends to the dashboard:

<figure><img alt="" src="/writes/comprehensive-platform-monitoring-for-ai-applications/7f4834728e971b3b.png" loading="lazy" decoding="async"></figure>

The Sentry dashboard immediately shows:

-   The error type and message
-   The exact line of code that threw the error
-   The stack trace showing how the error occurred
-   Environment information like browser, OS, and user details
-   Request data including URL, method, and headers

This simple test confirms that our Sentry integration is working properly and gives us confidence that real errors in our application will be captured as well

<figure><img alt="" src="/writes/comprehensive-platform-monitoring-for-ai-applications/9e6c0de6177891fc.png" loading="lazy" decoding="async"></figure>

## Deep Dive: Implementing Sentry for Chat Functionality

With Sentry confirmed to be working, let’s dive deeper into how we implemented error tracking for our chat functionality, which is the core of our application.

## 1\. Transaction Monitoring for Chat Sessions

We started by setting up transaction monitoring for the entire chat flow:

```
// app/(backend)/api/chat/route.ts
export async function POST(req: Request) {
  // Start a new Sentry transaction
  const transaction = Sentry.startTransaction({
    name: "api.chat.request",
    op: "http.server"
  });
  
  try {
    // Set up the context for this transaction
    Sentry.configureScope(scope => {
      scope.setTag("endpoint", "chat");
      scope.setTag("model", "gemini"); // Will be updated with actual model
    });
    
    const user = await getUserFromRequest();
    if (user) {
      // Add user context to Sentry
      Sentry.setUser({
        id: user.id,
        username: user.username,
        role: user.role
      });
    }
    
    // ... request processing ...
    
    // Mark transaction as succeeded
    transaction.setStatus("ok");
    return new Response(JSON.stringify(response), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    // Mark transaction as failed
    transaction.setStatus("internal_error");
    
    // Capture the error with Sentry
    Sentry.captureException(error, {
      tags: {
        endpoint: "chat"
      },
      extra: {
        route,
        method
      }
    });
    
    // ... error handling ...
  } finally {
    // Finish the transaction
    transaction.finish();
  }
}
```

This approach allows us to track the entire lifecycle of a chat request, from initiation to completion.

## 2\. Context-Rich Error Tracking

For chat-specific errors, we added detailed context to help with debugging:

```
// When generating an AI response
try {
  const result = await provider.generateResponse(enhancedMessages);
} catch (error) {
  Sentry.captureException(error, {
    tags: {
      component: "AIProvider",
      model: provider.getModelName(),
      provider: model
    },
    extra: {
      messageCount: enhancedMessages.length,
      lastMessagePreview: enhancedMessages[enhancedMessages.length - 1].content.substring(0, 100),
      serviceIds
    }
  });
  
  throw new Error(`Failed to generate AI response: ${error.message}`);
}
```

This approach gives us precise information about which AI model failed, what the input looked like, and which services were being used.

## 3\. Performance Monitoring for Chat Components

We tracked performance at key points in the chat flow:

```
// app/(backend)/api/chat/route.ts

// Add breadcrumb for AI generation start
Sentry.addBreadcrumb({
  category: 'ai',
  message: 'Generating AI response',
  level: 'info',
  data: {
    model: provider.getModelName(),
    provider: model,
    messageCount: enhancedMessages.length
  }
});

// Generate AI response
const result = await provider.generateResponse(enhancedMessages);

// Add breadcrumb for AI generation completion
Sentry.addBreadcrumb({
  category: 'ai',
  message: 'AI response generated',
  level: 'info',
  data: {
    tokenCount: result.usage?.completionTokens || 0,
    finishReason: result.finishReason || 'unknown'
  }
});
```

By tracking performance at these critical points, we could identify bottlenecks and optimize our application.

## 4\. Frontend Error Tracking

We also implemented error boundaries in our React components to catch and report frontend issues:

```
// app/(frontend)/(chat)/error-boundary.tsx
'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';

export default function ChatErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to Sentry
    Sentry.captureException(error, {
      tags: { component: 'ChatInterface' }
    });
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center h-full">
      <h2 className="text-2xl font-bold text-red-600">Something went wrong!</h2>
      <p className="text-gray-700 my-4">Our team has been notified about this issue.</p>
      <button
        onClick={reset}
        className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
      >
        Try again
      </button>
    </div>
  );
}
```

This ensured that even if our frontend components failed, we would still capture the error and provide a graceful fallback for users.

## Setting Up Custom Alerts

Beyond capturing errors, we set up custom alerts in Sentry to notify our team Discord using webhook when critical issues occurred:

<figure><img alt="" src="/writes/comprehensive-platform-monitoring-for-ai-applications/930cce2a40463b30.png" loading="lazy" decoding="async"></figure>

When an error occurs, it automatically sends a message to the Discord server:

<figure><img alt="" src="/writes/comprehensive-platform-monitoring-for-ai-applications/0fb00e0a8cca23aa.png" loading="lazy" decoding="async"></figure>

This way, we can identify errors the moment it appears even when not opening the sentry’s dashboard, avoid delaying error investigation, and make it more collaborative.

## Lessons Learned and Best Practices

Through our implementation process, we discovered several key lessons:

1.  **Start with standard metrics, then customize**: Begin with standard application metrics before adding domain-specific ones.
2.  **Focus on business-relevant metrics**: While technical metrics are important, the most valuable insights came from metrics that connected to business goals (like token usage and service selection patterns).
3.  **Use middleware for consistent metrics**: We initially struggled with scattered metric implementations. Centralizing them in middleware would have been more maintainable.
4.  **Combine quantitative and qualitative data**: Metrics tell you what’s happening, but error tracking tells you why. Using both together provides the complete picture.
5.  **Set up alerts early**: Don’t wait for problems to occur. Setting up proactive alerts saved us from several potential issues.

## Benefits Realized

The investment in our monitoring infrastructure has paid dividends in several ways:

1.  **Faster debugging**: When issues occur, we now have the context to debug them faster.
2.  **Cost optimization**: Token usage metrics helped us optimize prompts and reduce our AI service costs.
3.  **Performance improvements**: Response time metrics highlighted slow API endpoints that we were able to optimize.
4.  **Informed feature development**: Service selection patterns showed us which capabilities were most valuable to users

## Conclusion

Implementing a comprehensive monitoring strategy for our AI Report Generator has transformed our ability to maintain high quality and reliability. The combination of Prometheus, Grafana, and Sentry gives us visibility into all aspects of our application’s performance and user experience.

For teams building AI applications, I strongly recommend investing in custom metrics that capture your specific domain. Generic application metrics aren’t enough when dealing with AI models, token usage, and specialized user workflows.

As we continue to evolve our platform, our monitoring infrastructure will grow with it, ensuring we can maintain reliability while pushing the boundaries of what’s possible with AI-powered reports.
