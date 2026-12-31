---
title: Implementing Secure Programming Practices in Modern Web Applications
date: '2025-05-05'
description: >-
  Security is a cornerstone of modern web development. This article shares how
  we applied OWASP Top 10 guidelines to build a secure Next.js-based AI Report
  Generator, an application that gener…
image: >-
  /writes/implementing-secure-programming-practices-in-modern-web-applications/af567a7c9091d652.jpg
tags:
  - secure-programming
  - nextjs
---
<figure><img alt="" src="/writes/implementing-secure-programming-practices-in-modern-web-applications/af567a7c9091d652.jpg" loading="lazy" decoding="async"><figcaption>Secure Programming in Web Applications (source: <a href="https://www.headspin.io/blog/improving-software-security-in-2022">headspin.io</a>)</figcaption></figure>

Security is a cornerstone of modern web development. This article shares how we applied OWASP Top 10 guidelines to build a secure Next.js-based AI Report Generator, an application that generates reports through interactive chat sessions, storing potentially sensitive conversation history. Aimed at developers with some web development experience, we’ll explore how we implemented secure programming practices to protect user data while ensuring functionality.

The OWASP Top 10 is a widely recognized framework that lists the most critical web application security risks. By addressing key risks like Broken Access Control and Cryptographic Failures, we created a robust chat history feature. Let’s dive into our approach, complete with code examples and lessons learned.

Building AI chat applications that store conversation history introduces substantial security challenges. As part of our development journey for the ai-report-generator project, we conducted a comprehensive security assessment based on OWASP guidelines. This article shares our approach to implementing secure chat history functionality, focusing on how we addressed several critical OWASP Top 10 security risks.

## Why OWASP Matters

<figure><img alt="" src="/writes/implementing-secure-programming-practices-in-modern-web-applications/139e29207d9098e6.jpg" loading="lazy" decoding="async"><figcaption>OWASP 2021 Top 10 List (source: <a href="https://www.linkedin.com/pulse/owasp-top-10-understanding-most-critical-application-risks-hannachi-ykmde/">LinkedIn.com</a>)</figcaption></figure>

The OWASP Top 10, compiled by security experts, highlights the most prevalent and impactful web application vulnerabilities. For our AI Report Generator, we prioritized four risks most relevant to our chat history feature, which handles user authentication, data encryption, and session management:

-   **A01:2021 — Broken Access Control**: Prevents unauthorized access to resources.
-   **A02:2021 — Cryptographic Failures**: Ensures secure data protection.
-   **A07:2021 — Identification and Authentication Failures**: Secures user authentication.
-   **A08:2021 — Software and Data Integrity Failures**: Maintains data consistency.

## Securing the Application

We addressed each OWASP risk with targeted security measures, ensuring our chat history feature is both functional and secure. Below, we detail our approach with code examples.

## A01:2021 — Broken Access Control

Broken Access Control, the top OWASP risk, occurs when users can access unauthorized resources. For example, an attacker could access another user’s chat history without proper checks. To prevent this, we enforced ownership verification in every database query, mitigating Insecure Direct Object References (IDOR). Our middleware further ensures role-based access, protecting routes like /admin and /api/\* as defined in the matcher configuration.

Here’s how our middleware and route handler enforce access control: . Here’s how we implemented access control in our chat session route handler:

```
// middleware.ts: Enforce role-based access and token refresh
export async function middleware(req: NextRequest, event: NextFetchEvent) {
  const { pathname } = req.nextUrl;

  if (isAuthRoute(pathname)) {
    return NextResponse.next();
  }

  let accessToken = req.cookies.get("access_token")?.value ?? null;
  const refreshToken = req.cookies.get("refresh_token")?.value ?? null;

  let user = accessToken ? await verifyAccessToken(accessToken) : null;

  if (!user && refreshToken) {
    accessToken = await refreshAccessToken(refreshToken);
    user = accessToken ? await verifyAccessToken(accessToken) : null;
  }

  if (!user) {
    return NextResponse.redirect(new URL('/login', req.nextUrl.origin));
  }

  if (user.exp && isTokenAboutToExpire(user.exp)) {
    event.waitUntil(
      (async () => {
        if (refreshToken) {
          await refreshAccessToken(refreshToken);
        }
      })()
    );
  }

  if (isApiRoute(pathname)) {
    event.waitUntil(logAccess(user.id, pathname, user.role));
    return NextResponse.next();
  }

  const redirectURL = getRedirectURL(user.role, pathname);
  if (redirectURL && redirectURL !== pathname) {
    return NextResponse.redirect(new URL(redirectURL, req.nextUrl.origin));
  }

  return NextResponse.next();
}



```

Here’s how we implemented access control in our chat session route handler:

```
// Session access control in chat session route handler
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromRequest();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    
  // OWASP A01: Prevent IDOR by enforcing object-level authorization
    const session = await prisma.chatSession.findUnique({
      where: { id, userId: user.id }, // User can only access their own sessions
      },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    if (!session) {
      // Return 404 instead of 403 to avoid information disclosure
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    return NextResponse.json({ session });
  } catch (error) {
    console.error('Error fetching chat session:', error);
    return NextResponse.json({ error: 'Failed to fetch chat session' }, { status: 500 });
  }
}
```

We also implement ownership checks in the deletion route:

```
// From app/api/chat-sessions/[id]/route.ts
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getUserFromRequest();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const id = params.id;
    
    // First check if session exists and belongs to user
    const session = await prisma.chatSession.findUnique({
      where: {
        id,
        userId: user.id
      }
    });

    if (!session) {
      return NextResponse.json({ error: 'Chat session not found' }, { status: 404 });
    }

    // Delete session (cascades to messages)
    await prisma.chatSession.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting chat session:', error);
    return NextResponse.json({ error: 'Failed to delete chat session' }, { status: 500 });
  }
}
```

Our role-based middleware provides additional access control:

```
// check user role for api routes
if (isApiRoute(pathname)) {
  event.waitUntil(logAccess(user.id, pathname, user.role));
  return NextResponse.next();
}

const redirectURL = getRedirectURL(user.role, pathname);
if (redirectURL && redirectURL !== pathname) {
  return NextResponse.redirect(new URL(redirectURL, req.nextUrl.origin));
}
```

**Key Measures**:

-   Verify user ownership in queries (userId: user.id).
-   Log access for auditing via logAccess.
-   Redirect users to role-appropriate routes (e.g., /admin for ADMIN).
-   Use jose for secure token verification in middleware.
-   Protect specific routes via matcher: \[“/”, “/admin/:path\*”, “/api/:path\*”\].

This pattern is consistently applied across all session-related API endpoints to prevent Insecure Direct Object References (IDOR), a subcategory of Broken Access Control in the OWASP classification.

By including the authenticated user’s ID in every database query that retrieves sessions or messages, we ensure users can only access resources they own, regardless of the session ID provided in the URL.

## A02:2021 — Cryptographic Failures

Cryptographic Failures can expose sensitive data if encryption is mishandled. Without proper cryptography, attackers could steal or forge tokens, compromising user sessions. We addressed this with secure JWT implementation, using jsonwebtoken in AuthService and rotating refresh tokens by deleting old ones before issuing new ones.

Here’s our token generation and cookie-setting logic:

```
class AuthService {
  generateAccessToken(payload: Payload): string {
    return jwt.sign(payload, config.JWT_ACCESS_SECRET, {
      expiresIn: config.JWT_ACCESS_EXPIRES,
    });
  }

  async generateRefreshToken(payload: Payload): Promise<string> {
    const token = jwt.sign(payload, config.JWT_REFRESH_SECRET, {
      expiresIn: config.JWT_REFRESH_EXPIRES,
    });

    // OWASP A02: Store refresh tokens for validation & revocation
    await prisma.refreshToken.create({
      data: {
        token,
        userId: payload.id,
      },
    });
    return token;
  }

  putTokenInCookie(
    response: NextResponse,
    accessToken: string,
    refreshToken: string
  ): NextResponse {
    response.cookies.set("access_token", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: config.JWT_ACCESS_EXPIRES,
    });
    response.cookies.set("refresh_token", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: config.JWT_REFRESH_EXPIRES,
    });
    return response;
  }

  async refreshToken(refreshToken: string): Promise<{ newAccessToken: string; newRefreshToken: string }> {
    const decoded = this.verifyToken(refreshToken, config.JWT_REFRESH_SECRET);
    if (!decoded) {
      throw new UnauthorizedResponse("Invalid or expired refresh token");
    }

    const storedToken = await prisma.refreshToken.findFirst({
      where: { userId: decoded.id },
    });

    if (!storedToken || storedToken.token !== refreshToken) {
      throw new UnauthorizedResponse("Invalid refresh token");
    }

    // OWASP A02: Delete old refresh tokens to prevent reuse
    await prisma.refreshToken.deleteMany({ where: { userId: decoded.id } });
    const user = await prisma.user.findUnique({ where: { id: decoded.id } });

    const newAccessToken = this.generateAccessToken({
      id: user!.id,
      role: user!.role,
    });
    const newRefreshToken = await this.generateRefreshToken({
      id: user!.id,
    });

    return { newAccessToken, newRefreshToken };
  }
}
```

**Key Measures**:

-   Use strong secret keys stored in environment variables.
-   Implement short-lived access tokens (e.g., 15 minutes).
-   Set HTTP-only, secure, and SameSite cookies for both tokens.
-   Rotate refresh tokens, deleting old ones to prevent reuse.
-   Store refresh tokens in the database for validation and revocation.

_Trade-off_: Short-lived tokens increase server load due to frequent refreshes. We optimized this by caching token validation results where safe.

## A07:2021 — Identification and Authentication Failures

Authentication vulnerabilities can compromise an entire application. To address OWASP A07, we implemented robust token verification, user status checks, and session management, including logout functionality to invalidate refresh tokens. Our singleton AuthService ensures consistent authentication logic.

```
class AuthService {
  async verify(token: string): Promise<Payload> {
    const decoded = this.verifyToken(token, config.JWT_ACCESS_SECRET);
    if (!decoded) {
      throw new UnauthorizedResponse("Invalid or expired access token");
    }

    // OWASP A07: Verify user still exists and is active
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, role: true, name: true, isActive: true },
    });

    if (!user) throw new NotFoundResponse("User not found");
    if (!user.isActive) throw new BadRequestResponse("User is not active");

    return user;
  }

  async logout(token: string): Promise<void> {
    const payload = this.verifyToken(token, config.JWT_ACCESS_SECRET);
    if (!token || !payload) {
      throw new UnauthenticatedResponse("Invalid or expired access token");
    }

    // OWASP A07: Invalidate refresh tokens on logout
    await prisma.refreshToken.deleteMany({ where: { userId: payload.id } });
  }
}
```

**Key Measures**:

-   Cryptographically verify tokens to detect tampering.
-   Check user status (isActive) for account lockout.
-   Invalidate refresh tokens on logout to end sessions.
-   Use selective data retrieval to limit exposed information.

_Note_: Multi-factor authentication (MFA) was not implemented due to project scope but is recommended by OWASP for high-security applications.

## A08:2021 — Software and Data Integrity Failures

Data integrity failures can lead to corrupted or inconsistent data. Without cascade deletion, orphaned chat messages could cause data exposure or inconsistencies. We used Prisma’s cascade deletion to ensure integrity, automatically removing related records when parent objects are deleted. Input validation (e.g., sanitizing chat content) is handled via external libraries like Zod (planned for future enhancements).

```
model ChatSession {
  id        String      @id @default(uuid()) @db.Uuid
  title     String
  userId    String      @db.Uuid
  user      User        @relation(fields: [userId], references: [id], onDelete: Cascade)
  messages  ChatMessage[]
  createdAt DateTime    @default(now())
  updatedAt DateTime    @updatedAt
}

model ChatMessage {
  id        String      @id @default(uuid()) @db.Uuid
  content   String      @db.Text
  role      String      // "user" or "assistant"
  modelUsed String?     // Tracks which AI model generated this response
  sessionId String      @db.Uuid
  session   ChatSession @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  createdAt DateTime    @default(now())
}
```

**Key Measures**:

-   Use cascade deletion to prevent orphaned records.
-   Plan input validation with libraries like Zod for content sanitization.
-   Track modelUsed for traceability of AI-generated responses.

## Testing and Validation

A robust testing strategy is critical to ensure security, especially for OWASP risks like A01 (Broken Access Control) and A07 (Identification and Authentication Failures). We combine unit testing with static code analysis to validate our application.

### Unit Testing with Jest

We used Jest to test our chat sessions API, covering happy paths, unauthorized access, IDOR protection, and error handling. Below are key test cases demonstrating our approach:

```
// Testing unauthorized access (A07)
test("should return 401 if user is not authenticated when fetching a specific session", async () => {
  (getUserFromRequest as jest.Mock).mockResolvedValue(null);
  const request = new NextRequest('http://localhost/api/chat-sessions/session-123');
  const response = await GET_ITEM(request, { params: Promise.resolve({ id: 'session-123' }) });
  expect(response.status).toBe(401);
  expect(prisma.chatSession.findUnique).not.toHaveBeenCalled();
});

// Testing IDOR protection (A01)
test("should return 404 if user does not own the session", async () => {
  (getUserFromRequest as jest.Mock).mockResolvedValue({ id: 'user-123' });
  (prisma.chatSession.findUnique as jest.Mock).mockResolvedValue({
    id: 'session-123',
    title: 'Other User Session',
    userId: 'other-user-456'
  });
  const request = new NextRequest('http://localhost/api/chat-sessions/session-123', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'New Title' })
  });
  const response = await PATCH(request, { params: Promise.resolve({ id: 'session-123' }) });
  expect(response.status).toBe(404);
  expect(prisma.chatSession.update).not.toHaveBeenCalled();
});

// Testing session creation
test("should create a new chat session", async () => {
  const mockUser = { id: 'user-123', email: 'test@example.com' };
  (getUserFromRequest as jest.Mock).mockResolvedValue(mockUser);
  const mockCreatedSession = {
    id: 'new-session-id',
    title: 'New Chat',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    userId: 'user-123',
  };
  (prisma.chatSession.create as jest.Mock).mockResolvedValue(mockCreatedSession);
  const request = new Request('http://localhost/api/chat-sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'New Chat' }),
  });
  const response = await POST(request);
  const data = await response.json();
  expect(response.status).toBe(201);
  expect(data.session).toEqual(mockCreatedSession);
});
```

### Security Analysis with SonarQube

<figure><img alt="" src="/writes/implementing-secure-programming-practices-in-modern-web-applications/2a51298182b92de8.png" loading="lazy" decoding="async"><figcaption>SonarQube Analysis&nbsp;Result</figcaption></figure>

We enhanced our testing with SonarQube, a static analysis tool, to assess code quality and security. The latest report for our project shows **0 Security Hotspots,** which means no critical vulnerabilities detected. SonaqrQube marks security hotspots based on potential dangers from OWASP’s Top 10 ([https://docs.sonarsource.com/sonarqube-server/latest/user-guide/security-hotspots/](https://docs.sonarsource.com/sonarqube-server/latest/user-guide/security-hotspots/)). These hotspots area marks areas which needs extra attention to avoid potential security gaps like insecure data storage or vulnerable dependencies. Addressing these issues is a priority to meet quality gates and maintain a secure codebase.

## Security Testing with OWASP ZAP

To ensure the security of my application, I utilized [OWASP ZAP (Zed Attack Proxy)](https://www.zaproxy.org/), a widely used open-source tool for finding vulnerabilities in web applications. ZAP is designed to help developers and testers automatically discover security issues during development and testing phases, making it an essential part of a secure software development lifecycle.

## What is ZAP?

OWASP ZAP is a free, open-source security scanner maintained by the Open Web Application Security Project (OWASP). It acts as a “man-in-the-middle proxy,” intercepting and analyzing traffic between your browser and the web application. ZAP can perform both automated and manual security testing, identifying vulnerabilities such as:

-   Cross-Site Scripting (XSS)
-   Cross-Site Request Forgery (CSRF)
-   Missing security headers (e.g., Content Security Policy)
-   Insecure cookies
-   And many more

ZAP is user-friendly, supports scripting for advanced use cases, and can be integrated into CI/CD pipelines for continuous security testing.

## Results of the ZAP Scan

After running ZAP against my application, several security issues were detected. The most notable findings included:

**1\. Absence of Anti-CSRF Tokens**  
ZAP flagged that some HTML forms in my application did not include anti-CSRF tokens. This means that the application was potentially vulnerable to Cross-Site Request Forgery attacks, where a malicious site could trick a logged-in user into submitting unwanted requests.

**2\. Content Security Policy (CSP) Header Not Set**  
The scan also revealed that my application was not sending a Content Security Policy (CSP) header. Without a CSP, the application is more susceptible to Cross-Site Scripting (XSS) and data injection attacks, as there are no restrictions on where scripts and other resources can be loaded from.

## Diagnosis and Next Steps

<figure><img alt="" src="/writes/implementing-secure-programming-practices-in-modern-web-applications/5367e3fd40f5212f.png" loading="lazy" decoding="async"><figcaption>ZAP’s result</figcaption></figure>

The ZAP findings highlighted important areas for improvement in my application’s security posture:

-   **CSRF Protection:**  
    The absence of anti-CSRF tokens means that forms and state-changing requests are not protected against unauthorized actions performed by third parties. To address this, I plan to implement CSRF protection middleware and ensure that all forms include unique, server-validated tokens.
-   **Content Security Policy:**  
    Not having a CSP header increases the risk of XSS attacks. I will configure my application to send a strict CSP header, limiting the sources from which scripts and other resources can be loaded.

By acting on these findings, I can significantly reduce the risk of common web vulnerabilities. Regularly scanning with tools like ZAP and promptly addressing the issues they uncover is a crucial part of maintaining a secure software application.

**Testing Strategy**:

-   **Unit Tests with Jest**: Verify unauthorized access, IDOR, session creation, updates, and deletions.
-   **Penetration Testing**: Use other tools like Burp Suite to simulate attacks (e.g., token tampering, SQL injection).
-   **Code Reviews**: Conduct regular reviews to catch security oversights.
-   **Error Handling**: Test database failures and edge cases to ensure robustness.

## Key Takeaways

-   **Enforce Ownership**: Verify user ownership in queries to prevent IDOR.
-   **Secure Tokens**: Use short-lived, HTTP-only tokens with rotation.
-   **Validate Continuously**: Combine unit tests, penetration testing, and audits.
-   **Balance Trade-offs**: Optimize performance while prioritizing security.

## Conclusion and Next Steps

Building a secure AI Report Generator taught us that security is an ongoing journey. One challenge was ensuring refresh token rotation without impacting performance, which we addressed by optimizing database queries and caching. By sharing our approach, we hope to inspire other developers to apply OWASP guidelines in their projects.

Try implementing these practices in your applications, explore OWASP’s resources, or share your security tips in the comments. For more details, check out OWASP’s Top 10 page or experiment with our code patterns in your projects. community’s understanding of how to apply OWASP guidelines in modern AI applications, particularly those handling sensitive conversation data.
