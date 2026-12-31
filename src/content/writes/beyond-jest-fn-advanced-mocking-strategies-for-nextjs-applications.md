---
title: 'Beyond Jest.fn(): Advanced Mocking Strategies for NextJS Applications'
date: '2025-05-14'
description: >-
  In modern web development, applications often integrate multiple services,
  databases, and external APIs. Testing these interconnected components in
  isolation is critical but challenging. How…
tags:
  - nextjs
  - testing
  - react
  - vercel
---
## Why Test Isolation Matters

In modern web development, applications often integrate multiple services, databases, and external APIs. Testing these interconnected components in isolation is critical but challenging. How do you test code that depends on a specific database state or an external API without actually calling those systems?

This article explores advanced test isolation techniques — using mocks and stubs — implemented in our Next.js AI Report Generator project, which uses AI models like Deepseek and Gemini to generate analytical reports from database schemas. I’ll share concrete examples of how we solved complex testing challenges, focusing on practical techniques that go beyond basic unit tests.

## Understanding Test Isolation: Mocks vs. Stubs

Before diving into implementation, let’s clarify the difference between mocks and stubs:

**Stubs** provide canned answers to calls made during tests, helping control the indirect input path to the code under test. They’re simpler replacements for dependencies that return predefined responses.

**Mocks** are more sophisticated, verifying how the system under test interacts with dependencies. Mocks not only provide predefined responses but also verify that specific calls were made with expected parameters.

In practice, Jest’s jest.fn() can serve as both a stub (when you define return values) and a mock (when you verify calls).

## Basic Mocking with Jest: The Foundation

Let’s start with a basic example from our project. When testing our chat API, we needed to isolate it from the authentication system:

```
// Basic authentication mock
jest.mock('@/app/(backend)/utils/authUtils', () => ({
  getUserFromRequest: jest.fn().mockResolvedValue({ 
    id: 'test-user-id',
    email: 'test@example.com',
    role: 'USER'
  })
}));
```

This simple mock allows us to:

1.  Test our API without a real authentication system
2.  Control the user context for each test
3.  Focus on testing business logic, not authentication

However, real-world applications require more sophisticated approaches.

## Complex Mocks for External Services

Our chat API integrates with multiple AI models through the Vercel AI SDK. Testing this integration presented several challenges:

1.  AI model calls are expensive and slow
2.  Responses need to be deterministic for tests
3.  We need to verify correct parameters are sent to the models

Here’s how we handled this complexity:

```
// Mock the AI SDK
jest.mock('ai', () => ({
  generateText: jest.fn().mockResolvedValue({
    text: 'Mocked response',
    finishReason: 'stop',
    usage: {
      promptTokens: 10,
      completionTokens: 20,
    },
  }),
}));

// Mock specific model providers
jest.mock('@ai-sdk/google', () => ({
  google: jest.fn().mockReturnValue('mocked-model'),
}));

jest.mock('@ai-sdk/deepseek', () => ({
  deepseek: jest.fn().mockReturnValue('mocked-deepseek-model'),
}));
```

This approach allowed us to simulate AI responses without making actual API calls, but it also enabled advanced testing scenarios:

```
it('selects the correct model based on request parameter', async () => {
  const req = new NextRequest('http://localhost/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'Hello' }],
      model: 'deepseek',
    }),
  });

  const response = await POST(req);
  expect(response.status).toBe(200);

  const responseBody = await response.json();
  expect(responseBody.metadata).toHaveProperty('modelUsed', 'deepseek');
});
```

This test verifies that our route handler correctly passes the requested model to the AI provider — something impossible without proper mocking.

## Beyond Simple Returns: Mock Implementation Functions

Sometimes simply returning a fixed value isn’t enough. For testing RAG (Retrieval Augmented Generation) functionality, we needed mocks that behave differently based on input:

```
jest.mock('@/lib/schema-embedding', () => ({
  findRelevantSchemaContent: jest.fn().mockImplementation((query, schemaIds = []) => {
    if (query.includes('table structure')) {
      return Promise.resolve([
        { content: 'CREATE TABLE users (id INT, name VARCHAR(255))', schemaId: 1, similarity: 0.92 }
      ]);
    }
    return Promise.resolve([]);
  }),
}));
```

This mock implementation:

1.  Returns relevant schema content when the query includes “table structure”
2.  Returns an empty array for other queries
3.  Simulates the actual behavior of our vector search

This allowed us to test our RAG enhancement logic without needing a real vector database:

```
it('enhances messages with relevant RAG content when found', async () => {
  // Create a spy on generateText to check what messages are passed to it
  const generateTextSpy = jest.spyOn(require('ai'), 'generateText');
  
  const req = new NextRequest('http://localhost/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'Show me the table structure' }],
    }),
  });

  await POST(req);

  // Verify the system prompt was added with RAG content
  const call = generateTextSpy.mock.calls[0][0];
  const systemMessage = call.messages.find(m => m.role === 'system');
  expect(systemMessage?.content).toContain('CREATE TABLE users');
});
```

## Database Mocking: The Prisma Challenge

One of the most complex aspects of our testing was mocking Prisma, our ORM. Unlike simple functions, Prisma requires sophisticated mocking to handle queries, relations, and transactions.

Here’s our approach:

```
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    schema: {
      findUnique: jest.fn(),
    },
    chatSession: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    chatMessage: {
      create: jest.fn(),
    }
  },
}));
```

This structure allows us to:

1.  Mock different Prisma models independently
2.  Set up different return values for different tests
3.  Verify database operations without touching a real database

For example, to test ownership verification in our chat sessions:

```
it('returns 404 when session does not belong to user', async () => {
  // Mock session not found
  prisma.chatSession.findUnique = jest.fn().mockResolvedValue(null);
  
  const req = new NextRequest('http://localhost/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'Hello' }],
      sessionId: 'invalid-session-id'
    }),
  });

  const response = await POST(req);
  expect(response.status).toBe(404);
  
  const responseBody = await response.json();
  expect(responseBody).toHaveProperty('error', 'Session not found');
});
```

This test verifies that our API correctly handles the case when a user tries to access a session they don’t own — a critical security feature.

## Dynamic Mocking: Changing Behavior Between Tests

For more complex test suites, we need to change mock behavior between tests. Here’s how we implemented this for testing schema context enhancement:

```
beforeEach(() => {
  jest.clearAllMocks();
  // Mock the schema data to be returned by prisma
  (prisma.schema.findUnique as jest.Mock).mockResolvedValue({
    id: 1,
    name: 'Test Schema',
    schemaText: 'CREATE TABLE users (id INT, name VARCHAR(255))',
    description: 'Test schema description',
    createdAt: new Date(),
  });
});

it('handles invalid schemaId gracefully', async () => {
  // Override the mock for this specific test
  (prisma.schema.findUnique as jest.Mock).mockResolvedValue(null);

  const req = new NextRequest('http://localhost/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'Show users' }],
      schemaId: '999', // Non-existent schema
    }),
  });

  const response = await POST(req);
  expect(response.status).toBe(200);

  const responseBody = await response.json();
  expect(responseBody.metadata).toHaveProperty('schemaIncluded', false);
});
```

By resetting mocks and setting up specific behaviors for each test, we achieve fine-grained control over our testing environment.

## Spy on Internal Behavior: Verifying Correctness

Sometimes we need to verify not just the output but also internal behavior. Jest spies allow us to inspect function calls without changing their implementation:

```
it('enhances user message with schema context when schemaId is provided', async () => {
  // Create a spy on generateText
  const generateTextSpy = jest.spyOn(require('ai'), 'generateText');
  
  const req = new NextRequest('http://localhost/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'Show users' }],
      schemaId: '1',
    }),
  });

  await POST(req);

  // Verify that generateText was called with enhanced messages
  const call = generateTextSpy.mock.calls[0][0];
  const lastMessage = call.messages[call.messages.length - 1];
  
  // Check that the message was enhanced with schema context
  expect(lastMessage.content).toContain('SQL Schema');
});
```

This test verifies that our application correctly enhances user prompts with schema context before sending them to the AI model — a core feature of our application.

## Error Injection: Testing Error Handling

Another crucial aspect of testing is verifying that our code handles errors gracefully. Here’s how we injected errors to test our error handling:

```
it('handles database errors when fetching schema', async () => {
  // Mock prisma to throw an error
  (prisma.schema.findUnique as jest.Mock)
    .mockRejectedValue(new Error('Database error'));

  const req = new NextRequest('http://localhost/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'Show users' }],
      schemaId: '1',
    }),
  });

  const response = await POST(req);
  expect(response.status).toBe(200);

  // Verify that the error doesn't break the entire response
  const responseBody = await response.json();
  expect(responseBody.metadata).toHaveProperty('schemaIncluded', false);
});
```

This approach helps us verify that our application remains stable even when dependencies fail.

## AI Support in Testing: From Basic to Advanced

How did AI assist in creating these tests? Let’s examine the journey:

## Level 1: Basic AI-Generated Tests

Initially, I asked an AI assistant to generate tests for our chat route. It produced simple tests like:

```
it('should return 200 with valid input', async () => {
  const req = new Request('http://localhost/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'Hello' }],
    }),
  });

  const response = await POST(req);
  expect(response.status).toBe(200);
});
```

While functional, these tests lacked depth and didn’t test edge cases or complex integrations.

## Level 2: Refining AI-Generated Tests

I improved the AI-generated tests by:

1.  Adding tests for error cases
2.  Implementing proper mock resets between tests
3.  Adding specific assertions about response structure
4.  Organizing tests into logical groups

For example, I expanded the basic test to verify the entire response structure:

```
it('checks if the API works with normal input', async () => {
  const req = new NextRequest('http://localhost/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'Hello' }],
    }),
  });

  const response = await POST(req);
  expect(response.status).toBe(200);

  const responseBody = await response.json();
  expect(responseBody).toHaveProperty('aiResponse', 'Mocked response');
  expect(responseBody).toHaveProperty('userPrompt', 'Hello');
  expect(responseBody).toHaveProperty('messageId');
  expect(responseBody).toHaveProperty('metadata');
  expect(responseBody.metadata).toHaveProperty('modelUsed');
  expect(responseBody.metadata).toHaveProperty('finishReason');
});
```

## Level 3: Advanced Test Scenarios

The real breakthrough came when implementing tests for complex features like RAG and model switching. Here, I had to:

1.  Create complex mock implementations that varied by input
2.  Use Jest spies to verify internal behavior
3.  Implement test helpers to reduce duplication
4.  Mock conditional behavior for database queries

AI helped draft the structure, but I needed to significantly refine the implementation details.

## Level 4: Critical Analysis and Improvement

After implementing the tests, I critically analyzed their effectiveness:

1.  **Coverage Analysis**: I identified untested edge cases, particularly around error handling and security
2.  **Refactoring for Maintainability**: Consolidated duplicate setup code into beforeEach blocks
3.  **Performance Optimization**: Mocked only the minimum necessary dependencies
4.  **Documentation**: Added clear comments explaining test intentions

The final result was a comprehensive test suite that:

-   Achieves nearly 100% coverage of our chat API
-   Tests both happy paths and error conditions
-   Verifies security constraints
-   Remains fast and reliable

## Challenges and Solutions in Advanced Testing

During implementation, I encountered several challenges:

## Challenge 1: Maintaining Test Independence

**Problem**: Tests were affecting each other due to shared mocks.

**Solution**: Implemented proper mock resets in beforeEach blocks and used mockImplementation instead of mockReturnValue for stateful mocks.

```
beforeEach(() => {
  jest.clearAllMocks();
  // Reset mock implementations
  (prisma.schema.findUnique as jest.Mock)
    .mockResolvedValue({
      id: 1,
      name: 'Test Schema',
      schemaText: 'CREATE TABLE users (id INT, name VARCHAR(255))',
      description: 'Test schema description',
      createdAt: new Date(),
    });
});
```

## Challenge 2: Testing Asynchronous Code

**Problem**: Tests completed before asynchronous operations finished.

**Solution**: Used proper async/await patterns and verified state after operations completed.

```
it('saves user and AI messages to history when sessionId is provided', async () => {
  // Setup
  const req = new NextRequest('http://localhost/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'Hello' }],
      sessionId: 'session-id-123'
    }),
  });

  // Act - await the async operation
  await POST(req);

  // Assert - after async operation completes
  expect(prisma.chatMessage.create).toHaveBeenCalledTimes(2);
});
```

## Challenge 3: Mocking Complex Object Structures

**Problem**: Prisma returns complex objects with nested properties.

**Solution**: Implemented structured mock objects that match the expected shape.

```
prisma.chatSession.findUnique = jest.fn().mockImplementation(({ where, include }) => {
  if (include?.messages) {
    return Promise.resolve({
      id: 'session-id-123',
      userId: 'user123',
      title: 'Test Session',
      updatedAt: new Date(),
      messages: [{ content: 'Hello', role: 'user' }]
    });
  }
  
  return Promise.resolve({
    id: 'session-id-123',
    userId: 'user123',
    title: 'Test Session',
    updatedAt: new Date()
  });
});
```

## Conclusion: The Value of Advanced Test Isolation

Implementing this comprehensive testing suite has delivered significant benefits:

1.  **Confidence in Refactoring**: We can modify our code without fear of breaking existing functionality
2.  **Faster Development**: Tests catch issues early, reducing debugging time
3.  **Better Documentation**: Tests serve as documentation for expected behavior
4.  **Improved Design**: Testing forced us to create more modular, decoupled code

The techniques demonstrated here — complex mocking, spy verification, error injection, and dynamic test setup — go far beyond basic unit testing. They allow us to test complex integrations without the overhead of setting up real dependencies.

By mastering these advanced test isolation techniques, you can build more reliable applications while maintaining fast, deterministic tests. Whether you’re working with AI models, databases, or external APIs, proper mocking and stubbing are essential tools in your testing arsenal.

Remember: The goal isn’t just to have tests — it’s to have tests that give you confidence in your code’s correctness and resilience.
