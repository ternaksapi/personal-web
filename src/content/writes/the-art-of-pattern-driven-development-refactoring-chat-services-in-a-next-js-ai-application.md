---
title: >-
  The Art of Pattern-Driven Development: Refactoring Chat Services in a Next.js
  AI Application
date: '2025-05-15'
description: >-
  In modern software development, writing code that simply “works” is no longer
  sufficient. As applications grow in complexity, the need for maintainable,
  extensible, and testable code becomes…
tags:
  - refactoring
  - design-patterns
  - next
---
In modern software development, writing code that simply “works” is no longer sufficient. As applications grow in complexity, the need for maintainable, extensible, and testable code becomes paramount. This is where design patterns and thoughtful refactoring shine — they provide proven solutions to common architectural challenges.

In this article, I’ll analyze our approach to designing the Chat Services module in our AI Report Generator project. By implementing a pattern-driven architecture, we’ve created a system that not only meets current requirements but is also prepared for future evolution.

## The Evolution of a Pattern-Driven Architecture

When we started building our AI-powered chat interface, we were faced with several challenges:

1.  Supporting multiple AI models (Deepseek, Gemini) with different APIs
2.  Enhancing user messages with database schema context
3.  Managing complex state and error handling
4.  Creating a system that could easily accommodate new AI models

Rather than creating a monolithic service, we structured our solution around established design patterns to create a flexible, maintainable system.

## Strategy Pattern: Creating Interchangeable AI Model Providers

The Strategy pattern defines a family of algorithms, encapsulates each one, and makes them interchangeable. This pattern allowed us to abstract away the specifics of different AI model implementations:

```
export interface ModelProvider {
  generateResponse(messages: Message[]): Promise<GenerationResult>;
  getModelName(): string;
}

export class DeepseekProvider implements ModelProvider {
  generateResponse(messages: Message[]): Promise<GenerationResult> {
    const sdkMessages = messages as CoreMessage[];
    
    return generateText({
      model: deepseek('deepseek-chat'),
      messages: sdkMessages,
      system: AI_INSTRUCTION,
    });
  }

  getModelName(): string {
    return 'deepseek';
  }
}

export class GeminiProvider implements ModelProvider {
  generateResponse(messages: Message[]): Promise<GenerationResult> {
    const sdkMessages = messages as CoreMessage[];
    
    return generateText({
      model: google('gemini-2.0-flash'),
      messages: sdkMessages,
      system: AI_INSTRUCTION,
    });
  }

  getModelName(): string {
    return 'gemini';
  }
}
```

This implementation provides several key benefits:

1.  **Encapsulation**: Each provider encapsulates its own implementation details
2.  **Polymorphism**: We can use any provider interchangeably through the common interface
3.  **Isolation**: Changes to one provider don’t affect others
4.  **Testability**: Each provider can be unit tested in isolation

## Factory Method Pattern: Dynamic Provider Creation

The Factory Method pattern complements our Strategy implementation by managing the creation of model providers:

```
export class ModelFactory {
  private providers: Record<string, ModelProvider> = {
    'deepseek': new DeepseekProvider(),
    'gemini': new GeminiProvider(),
  };

  getProvider(modelName: string): ModelProvider {
    return this.providers[modelName] || this.providers['gemini'];
  }

  registerProvider(name: string, provider: ModelProvider): void {
    this.providers[name] = provider;
  }
}
```

This pattern gives us:

1.  **Centralized Provider Management**: A single point for creating providers
2.  **Runtime Provider Selection**: The ability to select providers dynamically
3.  **Fallback Mechanism**: Default provider when requested one isn’t available
4.  **Extensibility**: The registerProvider method allows adding new providers without modifying existing code

## Repository Pattern: Abstracting Data Access

To separate our business logic from data access concerns, we implemented the Repository pattern:

```
export interface SchemaRepository {
  getSchemaById(id: number): Promise<Schema | null>;
}

export class PrismaSchemaRepository implements SchemaRepository {
  async getSchemaById(id: number): Promise<Schema | null> {
    try {
      return await prisma.schema.findUnique({
        where: { id },
        select: { id: true, name: true, schemaText: true }
      });
    } catch (error) {
      console.error(`Error fetching schema with ID ${id}:`, error);
      return null;
    }
  }
}
```

This pattern:

1.  **Decouples Data Access**: Business logic doesn’t need to know how data is stored
2.  **Simplifies Testing**: Allows mocking of database operations
3.  **Centralizes Data Logic**: Provides a consistent API for data operations
4.  **Handles Errors**: Encapsulates error handling for data operations

## Dependency Injection: Promoting Loose Coupling

Our SchemaContextEnhancer class uses constructor-based dependency injection to receive its dependencies:

```
export class SchemaContextEnhancer {
  private repository: SchemaRepository;
  
  constructor(repository: SchemaRepository) {
    this.repository = repository;
  }
  
  async enhanceWithSchemaContext(
    messages: Message[], 
    schemaId: string | string[] | undefined
  ): Promise<{
    enhancedMessages: Message[],
    schemaIncluded: boolean,
    schemaName: string | null
  }> {
    // Implementation...
  }
}
```

This approach:

1.  **Reduces Coupling**: The class depends on abstractions, not concrete implementations
2.  **Enables Testing**: Makes it easy to inject mock dependencies
3.  **Supports Flexibility**: Allows changing implementations without modifying client code
4.  **Promotes Separation of Concerns**: Each class has a single responsibility

## Single Responsibility Principle in Action

Each class in our system has a clearly defined, single responsibility:

-   ModelProvider implementations — Handle specific AI model integrations
-   ModelFactory — Creates and manages model providers
-   SchemaRepository — Handles schema data access
-   SchemaContextEnhancer — Enhances messages with schema context
-   ResponseFormatter — Formats API responses
-   RequestValidator — Validates incoming requests
-   ErrorHandler — Handles error cases

This adherence to SRP makes the code more maintainable, testable, and easier to understand.

## Applying the Patterns: Real-World Benefits

These patterns don’t just look good in diagrams — they solve real problems in our application. Let’s look at how they’re used together:

```
// In our API route handler
export async function POST(req: Request) {
  const validator = new RequestValidator();
  const errorHandler = new ErrorHandler();
  
  try {
    const body = await req.json();
    const { messages, model = 'gemini', schemaId } = body;
    
    // Use validator
    const validation = validator.validateMessages(messages);
    if (!validation.isValid) {
      return new Response(
        JSON.stringify({ error: validation.error }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }
    
    // Use factory to get appropriate provider
    const factory = new ModelFactory();
    const provider = factory.getProvider(model);
    
    // Use repository and enhancer
    const repository = new PrismaSchemaRepository();
    const enhancer = new SchemaContextEnhancer(repository);
    
    // Enhance messages with schema context if needed
    const { enhancedMessages, schemaIncluded, schemaName } = 
      await enhancer.enhanceWithSchemaContext(messages, schemaId);
    
    // Generate response using the selected provider
    const result = await provider.generateResponse(enhancedMessages);
    
    // Format the response
    const formatter = new ResponseFormatter();
    const response = formatter.formatResponse(
      result, 
      messages, 
      provider.getModelName(),
      schemaId,
      schemaIncluded,
      schemaName
    );
    
    return Response.json(response);
  } catch (error) {
    return errorHandler.handleError(error);
  }
}
```

This implementation showcases how our design patterns work together to create a robust, maintainable system.

## Trade-offs and Considerations

While these patterns provide significant benefits, they also introduce trade-offs:

## Complexity vs. Flexibility Trade-off

The use of interfaces and multiple small classes increases the number of files and concepts to understand. However, this complexity is balanced by the flexibility gained:

-   We can add new AI models without changing existing code
-   We can switch models based on user preferences
-   We can fall back to alternative models when primary choices are unavailable

## Abstraction vs. Performance Trade-off

While abstraction through interfaces improves maintainability, it can introduce overhead:

```
// Additional method calls through interfaces
const schema = await repository.getSchemaById(id);
```

However, we’ve made this trade-off consciously because:

-   The performance impact is negligible compared to network calls to AI services
-   The maintainability benefits outweigh small performance costs
-   TypeScript’s compilation process can optimize some of these abstractions

## Testing Benefits

The design patterns significantly improve testability:

```
// Testing with a mock repository
const mockRepository: SchemaRepository = {
  getSchemaById: jest.fn().mockResolvedValue({
    id: 1,
    name: 'Test Schema',
    schemaText: 'CREATE TABLE users...'
  })
};

const enhancer = new SchemaContextEnhancer(mockRepository);
const result = await enhancer.enhanceWithSchemaContext([{role: 'user', content: 'query'}], '1');

expect(result.schemaIncluded).toBe(true);
```

## Reaching for Level 4: Performance Optimizations

While our current implementation satisfies Level 3 requirements (advanced design patterns with trade-offs), we can push toward Level 4 by implementing performance and resilience optimizations:

### Adding Caching for Schema Repository

```
export class CachedSchemaRepository implements SchemaRepository {
  private cache: Map<number, {schema: Schema, timestamp: number}> = new Map();
  private repository: SchemaRepository;
  private ttlMs: number;
  
  constructor(repository: SchemaRepository, ttlMs = 60000) {
    this.repository = repository;
    this.ttlMs = ttlMs;
  }
  
  async getSchemaById(id: number): Promise<Schema | null> {
    const cached = this.cache.get(id);
    const now = Date.now();
    
    // Return cached value if valid
    if (cached && (now - cached.timestamp < this.ttlMs)) {
      return cached.schema;
    }
    
    // Otherwise fetch fresh data
    const schema = await this.repository.getSchemaById(id);
    if (schema) {
      this.cache.set(id, {schema, timestamp: now});
    }
    
    return schema;
  }
}
```

This implementation would:

1.  Reduce database load
2.  Improve response times for frequently requested schemas
3.  Maintain the same interface, preserving compatibility
4.  Follow the Decorator pattern to add functionality without modifying the original class

## Circuit Breaker for AI Providers

To enhance resilience, we could implement a Circuit Breaker pattern:

```
export class CircuitBreakerModelProvider implements ModelProvider {
  private provider: ModelProvider;
  private failureCount: number = 0;
  private lastFailureTime: number = 0;
  private readonly maxFailures: number;
  private readonly resetTimeoutMs: number;
  private isOpen: boolean = false;
  
  constructor(provider: ModelProvider, maxFailures = 3, resetTimeoutMs = 30000) {
    this.provider = provider;
    this.maxFailures = maxFailures;
    this.resetTimeoutMs = resetTimeoutMs;
  }
  
  async generateResponse(messages: Message[]): Promise<GenerationResult> {
    if (this.isOpen) {
      // Check if circuit should be reset
      const now = Date.now();
      if (now - this.lastFailureTime > this.resetTimeoutMs) {
        this.isOpen = false;
        this.failureCount = 0;
      } else {
        throw new Error("Circuit is open - AI service unavailable");
      }
    }
    
    try {
      const result = await this.provider.generateResponse(messages);
      this.failureCount = 0;
      return result;
    } catch (error) {
      this.failureCount++;
      this.lastFailureTime = Date.now();
      
      if (this.failureCount >= this.maxFailures) {
        this.isOpen = true;
      }
      
      throw error;
    }
  }
  
  getModelName(): string {
    return this.provider.getModelName();
  }
}
```

This implementation would:

1.  Prevent cascading failures when AI services are unstable
2.  Automatically recover after a timeout period
3.  Reduce unnecessary calls to failing services
4.  Improve overall system stability

## Conclusion

Our AI Chat Services implementation demonstrates sophisticated application of design patterns to create a flexible, maintainable system. By using Strategy, Factory, Repository, and Dependency Injection patterns, we’ve built a foundation that can easily adapt to changing requirements and new AI model integrations.

The clear separation of concerns and well-defined interfaces make the system easy to understand, test, and extend. While there are trade-offs in terms of increased abstraction, the benefits of flexibility and maintainability outweigh these costs.

As Martin Fowler notes in his book on refactoring, “Any fool can write code that a computer can understand. Good programmers write code that humans can understand.” Our pattern-driven approach prioritizes human understanding, making our codebase more accessible to developers who need to maintain and extend it.

For projects considering similar architectures, the key takeaway is that design patterns aren’t just academic concepts — they’re practical tools that solve real problems in software development. By thoughtfully applying these patterns, we’ve created a system that’s not just functional today, but adaptable for tomorrow’s challenges.
