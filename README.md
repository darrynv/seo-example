# IndexPilot

An SEO analysis platform that provides detailed, actionable insights for any web page.

IndexPilot crawls a given URL, parses its HTML, and runs six specialized analyzers to produce category scores and an overall SEO health score. Each analysis generates prioritized recommendations sorted by severity, helping developers and content creators identify and fix SEO issues quickly. All audit results are persisted to a local SQLite database, providing a browsable history of past analyses.

## Features

- **URL analysis with detailed SEO scoring** -- enter any public URL and receive a comprehensive audit in seconds
- **6 analysis categories** -- meta tags, headings, content quality, images, links, and technical factors
- **Weighted overall score** -- a single 0-100 score calculated from category scores using configurable weights
- **Actionable recommendations** -- every detected issue becomes a prioritized recommendation sorted by severity
- **Audit history with pagination** -- browse and revisit past audits from the home page
- **SSRF prevention and rate limiting** -- server-side security including DNS resolution checks, private IP blocking, and per-IP rate limits
- **Optional AI insights** -- Gemini-powered prioritized action plans for audits and page comparisons
- **Real-time analysis feedback** -- loading states and immediate redirect to the results dashboard upon completion

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Database | SQLite via better-sqlite3 |
| HTML Parsing | Cheerio |
| Styling | Tailwind CSS v4 |
| Testing | Jest 30 + ts-jest |
| Runtime | Node.js 18+ |

## Quick Start

### Prerequisites

- Node.js 18 or later
- npm

### Installation

```bash
npm install
```

### Environment Variables

Create a `.env.local` file (or copy from `.env.example`) and set values as needed:

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `LLM_INSIGHTS_ENABLED` | No | `false` | Enables Gemini-generated insights when set to `true` |
| `GEMINI_API_KEY` | If insights enabled | - | Gemini API key |
| `GEMINI_MODEL` | No | `gemini-2.5-flash-lite` | Gemini model identifier |
| `LLM_INSIGHTS_TIMEOUT_MS` | No | `8000` | Timeout for LLM requests |
| `LLM_INSIGHTS_MAX_ISSUES` | No | `25` | Maximum issues/recommendations sent to the model |
| `LLM_INSIGHTS_MAX_ACTIONS` | No | `5` | Maximum action items requested from the model |
| `TRUST_PROXY` | No | `false` | Trust `x-forwarded-for` / `x-real-ip` headers for client IP |

### Development

```bash
npm run dev
```

Navigate to [http://localhost:3000](http://localhost:3000) to open the application.

### Production Build

```bash
npm run build
npm start
```

## Usage

### Analyzing a URL

1. Open the home page at `http://localhost:3000`.
2. Enter a public URL (e.g., `https://example.com`) into the input field.
3. Click **Analyze**. The application will fetch the page, run all six analyzers, and redirect you to the audit results dashboard.

### Reading the Results Dashboard

The audit detail page displays:

- **Overall Score** -- a large circular gauge showing the weighted aggregate score (0-100).
- **Category Scores** -- six smaller gauges, one for each analysis category: Meta Tags, Headings, Content, Images, Links, and Technical.
- **Recommendations** -- a prioritized list of issues found during analysis, each tagged with a severity badge (critical, warning, or info).
- **Detail Panels** -- expandable sections showing meta tag values, heading structure, content statistics, and technical checks.

### Score Color Coding

Scores are color-coded for quick interpretation:

| Score Range | Color | Label |
|------------|-------|-------|
| 80 - 100 | Green | Good |
| 60 - 79 | Amber | Needs Work |
| 0 - 59 | Red | Poor |

### Severity Badges

Issues and recommendations use the following severity levels:

| Severity | Color | Meaning |
|----------|-------|---------|
| Critical | Red | Major SEO problems that should be fixed immediately |
| Warning | Amber | Important issues that could impact SEO performance |
| Info | Blue | Minor improvements and best-practice suggestions |

## Project Structure

```
src/
├── app/                        # Next.js App Router pages and API routes
│   ├── page.tsx                # Home page with URL input and recent audits
│   ├── audit/
│   │   └── [id]/
│   │       └── page.tsx        # Audit results dashboard
│   └── api/
│       ├── analyze/
│       │   └── route.ts        # POST - Run SEO analysis on a URL
│       └── audits/
│           ├── route.ts        # GET - List audits with pagination
│           └── [id]/
│               └── route.ts    # GET - Fetch full audit details
├── components/                 # React UI components
│   ├── AuditDashboard.tsx      # Main dashboard layout for audit results
│   ├── ContentStatsPanel.tsx   # Word count and content statistics
│   ├── HeadingTreePanel.tsx    # Heading hierarchy visualization
│   ├── IssuesList.tsx          # Filterable list of detected issues
│   ├── MetaTagsPanel.tsx       # Meta tag values display
│   ├── RecentAudits.tsx        # Home page audit history list
│   ├── RecommendationsPanel.tsx # Prioritized recommendations
│   ├── ScoreCard.tsx           # Circular score gauge component
│   ├── ScoreOverview.tsx       # Overall + category score layout
│   ├── TechnicalChecksPanel.tsx # Technical SEO check results
│   ├── UrlInputForm.tsx        # URL submission form
│   └── ui/                    # Generic UI primitives (Card, Badge, Progress)
├── lib/
│   ├── analyzers/              # 6 SEO analyzers + runner
│   │   ├── index.ts            # Analysis runner (loads HTML, calls all analyzers)
│   │   ├── types.ts            # AnalyzerContext interface
│   │   ├── meta-analyzer.ts    # Title, description, canonical, OG tags
│   │   ├── heading-analyzer.ts # Heading hierarchy and structure
│   │   ├── content-analyzer.ts # Word count, readability, keyword density
│   │   ├── image-analyzer.ts   # Alt text, dimensions, optimization
│   │   ├── link-analyzer.ts    # Internal/external links, broken links
│   │   └── technical-analyzer.ts # HTTPS, doctype, structured data, performance
│   ├── crawler/
│   │   └── fetcher.ts          # HTTP fetcher with timeout and size limits
│   ├── db/
│   │   ├── index.ts            # Database singleton (survives HMR)
│   │   ├── schema.ts           # SQLite table definitions
│   │   └── queries.ts          # CRUD operations for sites, audits, issues
│   ├── scoring/
│   │   └── engine.ts           # Weighted score calculation and recommendation sorting
│   └── security/
│       ├── url-validator.ts    # SSRF prevention via DNS resolution + IP blocking
│       └── rate-limiter.ts     # Per-IP rate limiting and concurrency control
└── types/
    └── index.ts                # All TypeScript interfaces and type definitions
```

## API Reference

### POST /api/analyze

Submits a URL for SEO analysis. Fetches the page, runs all analyzers, persists the results, and returns scores with a redirect URL.

**Request:**

```json
{
  "url": "https://example.com"
}
```

**Response (200):**

```json
{
  "auditId": 1,
  "url": "https://example.com/",
  "scores": {
    "overall": 72,
    "categories": {
      "meta": 85,
      "heading": 60,
      "content": 78,
      "image": 45,
      "link": 90,
      "technical": 68
    },
    "recommendations": [
      {
        "priority": 1,
        "severity": "critical",
        "category": "image",
        "message": "3 images are missing alt text",
        "code": "MISSING_ALT"
      }
    ]
  },
  "redirect": "/audit/1"
}
```

**Error Responses:**

| Status | Reason |
|--------|--------|
| 400 | Invalid request body, missing URL, or URL validation failure |
| 429 | Rate limit exceeded or too many concurrent analyses |
| 500 | Analysis failed (page fetch error, parsing error, etc.) |

---

### GET /api/audits

Returns a paginated list of past audits, ordered by most recent first.

**Query Parameters:**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `limit` | number | 20 | Number of audits to return (max 100) |
| `offset` | number | 0 | Number of audits to skip |

**Response (200):**

```json
{
  "audits": [
    {
      "id": 1,
      "site_id": 1,
      "url": "https://example.com/",
      "status": "completed",
      "overall_score": 72,
      "meta_score": 85,
      "heading_score": 60,
      "content_score": 78,
      "image_score": 45,
      "link_score": 90,
      "technical_score": 68,
      "page_title": "Example Domain",
      "word_count": 420,
      "response_time_ms": 234,
      "error_message": null,
      "created_at": "2025-01-15T10:30:00.000Z",
      "completed_at": "2025-01-15T10:30:02.000Z"
    }
  ],
  "pagination": {
    "total": 42,
    "limit": 20,
    "offset": 0,
    "hasMore": true
  }
}
```

---

### GET /api/audits/[id]

Returns the full details of a single audit, including the site record, all detected issues, and prioritized recommendations.

**Response (200):**

```json
{
  "audit": {
    "id": 1,
    "site_id": 1,
    "url": "https://example.com/",
    "status": "completed",
    "overall_score": 72,
    "meta_score": 85,
    "heading_score": 60,
    "content_score": 78,
    "image_score": 45,
    "link_score": 90,
    "technical_score": 68,
    "page_title": "Example Domain",
    "word_count": 420,
    "response_time_ms": 234,
    "error_message": null,
    "created_at": "2025-01-15T10:30:00.000Z",
    "completed_at": "2025-01-15T10:30:02.000Z"
  },
  "site": {
    "id": 1,
    "url": "https://example.com/",
    "domain": "example.com",
    "created_at": "2025-01-15T10:30:00.000Z"
  },
  "issues": [
    {
      "id": 1,
      "audit_id": 1,
      "category": "image",
      "severity": "critical",
      "code": "MISSING_ALT",
      "message": "3 images are missing alt text",
      "details": { "count": 3 },
      "created_at": "2025-01-15T10:30:02.000Z"
    }
  ],
  "recommendations": [
    {
      "priority": 1,
      "severity": "critical",
      "category": "image",
      "message": "3 images are missing alt text",
      "code": "MISSING_ALT"
    }
  ]
}
```

**Error Responses:**

| Status | Reason |
|--------|--------|
| 400 | Invalid audit ID (not a number) |
| 404 | Audit not found |
| 500 | Database error |

## Scoring Algorithm

### Category Weights

The overall score is a weighted average of six category scores. Each category starts at 100 and is reduced by issue deductions.

| Category | Weight |
|----------|--------|
| Meta Tags | 25% |
| Technical | 20% |
| Content | 20% |
| Headings | 15% |
| Images | 10% |
| Links | 10% |

### Deduction Rules

Each analyzer starts with a score of 100 and applies deductions based on the severity of detected issues:

| Severity | Deduction |
|----------|-----------|
| Critical | -15 points |
| Warning | -7 points |
| Info | -2 points |

Category scores have a floor of 0 (they cannot go negative). The overall score is the weighted average of all category scores, rounded to the nearest integer.

### Recommendation Sorting

Recommendations are sorted by severity first (critical before warning before info), then by category weight (higher-weighted categories first within the same severity level). Each recommendation receives a priority number starting at 1.

## Security

### SSRF Prevention

All submitted URLs go through a multi-step validation process before any HTTP request is made:

- **Protocol restriction** -- only `http:` and `https:` protocols are accepted
- **Port restriction** -- only ports 80, 443, 8080, and 8443 are allowed
- **Credential blocking** -- URLs containing embedded usernames or passwords are rejected
- **URL length limit** -- URLs exceeding 2048 characters are rejected
- **DNS resolution** -- hostnames are resolved via DNS before fetching, and the resolved IP is checked against private ranges
- **Private IP blocking** -- requests to private/internal IP addresses are blocked, including IPv4 ranges (127.0.0.0/8, 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 169.254.0.0/16) and IPv6 equivalents (::1, fc/fd prefixes, fe80, IPv4-mapped private addresses)
- **Localhost blocking** -- direct references to `localhost` and `[::1]` are rejected

### Rate Limiting

- **Per-IP limit** -- 10 requests per minute per client IP address (based on `x-forwarded-for` or `x-real-ip` headers)
- **Concurrency limit** -- maximum 3 concurrent analyses across all clients
- **Retry-After header** -- 429 responses include a `Retry-After` header indicating when the client can retry

### Fetch Safety

- **Timeout** -- page fetches are aborted after 10 seconds
- **Response size limit** -- responses larger than 5 MB are rejected
- **Content-Type validation** -- only `text/html` and `application/xhtml+xml` responses are processed
- **Custom User-Agent** -- requests identify themselves as `IndexPilotBot/1.0 (SEO Intelligence)`

## Testing

Run the full test suite:

```bash
npm test
```

The project uses Jest 30 with ts-jest for TypeScript support. The `@/*` path alias is mapped in `jest.config.ts` so tests can import source modules using the same paths as the application.

### Test Structure

```
__tests__/
├── analyzers/                  # Unit tests for all 6 analyzers + runner
│   ├── meta-analyzer.test.ts
│   ├── heading-analyzer.test.ts
│   ├── content-analyzer.test.ts
│   ├── image-analyzer.test.ts
│   ├── link-analyzer.test.ts
│   ├── technical-analyzer.test.ts
│   └── runner.test.ts
├── api/                        # API route handler tests
│   ├── analyze.test.ts
│   └── audits.test.ts
├── crawler/
│   └── fetcher.test.ts         # HTTP fetcher tests
├── db/
│   └── queries.test.ts         # Database query tests
├── scoring/
│   └── engine.test.ts          # Score calculation tests
└── security/
    ├── url-validator.test.ts   # SSRF prevention tests
    └── rate-limiter.test.ts    # Rate limiting tests
```

### Coverage Areas

- **Analyzers** -- each analyzer is tested with various HTML inputs to verify correct issue detection and scoring
- **Scoring engine** -- tests verify weighted average calculation, deduction rules, recommendation sorting, and edge cases
- **Security** -- tests cover URL validation (protocol, port, private IPs, DNS resolution), rate limiting (per-IP limits, concurrency), and edge cases
- **API routes** -- tests verify request validation, error handling, and response shapes
- **Database** -- tests verify CRUD operations for sites, audits, and issues
- **Crawler** -- tests verify timeout handling, content-type validation, and size limits

## Known Limitations

- **Single-page analysis only** -- IndexPilot analyzes one URL at a time; it does not perform full-site crawls or follow links to discover pages
- **No JavaScript rendering** -- pages are fetched as static HTML using a simple HTTP client; content rendered by client-side JavaScript will not be analyzed
- **No authentication or authorization** -- all endpoints are publicly accessible with no user accounts or API keys
- **In-memory rate limiting** -- rate limit counters are stored in process memory and reset when the server restarts
- **SQLite concurrency** -- SQLite is suitable for development and low-traffic usage but is not designed for high-concurrency production workloads
- **No scheduled re-analysis** -- audits are triggered manually; there is no mechanism for periodic re-crawling or monitoring
