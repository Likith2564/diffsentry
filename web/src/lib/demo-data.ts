/** Sample API responses for the static demo build. All people, repos and findings are made up. */

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

const findings = [
  ["src/api/users.ts", 42, "security", "critical", "SQL built from request input", "The id parameter is concatenated into the query.", "Use a parameterized query."],
  ["src/auth/session.ts", 18, "security", "high", "Session token logged", "The raw token is written to application logs.", "Log a hash or omit it."],
  ["src/billing/charge.ts", 77, "bug", "high", "Charge can run twice", "A retry has no idempotency key.", "Pass an idempotency key."],
  ["src/jobs/export.ts", 31, "performance", "medium", "Query inside a loop", "One query runs per row.", "Fetch the rows in one query."],
  ["src/ui/table.tsx", 9, "style", "low", "Unstable list key", "The array index is used as a key.", "Use the record id."],
] as const;

const reviews = [
  [318, "Add user lookup endpoint", "acme/api", "priya-demo", "open", 1, [0, 1]],
  [315, "Retry failed charges", "acme/api", "sam-demo", "merged", 5, [2]],
  [92, "CSV export for invoices", "acme/web", "priya-demo", "merged", 9, [3, 4]],
  [88, "Refresh settings table", "acme/web", "sam-demo", "open", 16, [4]],
].map(([prNumber, title, repo, author, state, age, picks]) => {
  const createdAt = daysAgo(age as number);
  const issues = (picks as number[]).map((i) => {
    const [file, line, category, severity, name, explanation, suggestion] = findings[i];
    return { id: `${prNumber}-${i}`, file, line, category, severity, title: name, explanation, suggestion, codeSnippet: "", createdAt };
  });
  return {
    id: `r${prNumber}`,
    title: title as string,
    prNumber: prNumber as number,
    repo: repo as string,
    author: author as string,
    authorAvatar: null,
    headSha: "0000000",
    state: state as string,
    createdAt,
    updatedAt: createdAt,
    issueCount: issues.length,
    severityBreakdown: {},
    issues,
  };
});

const allIssues = reviews.flatMap((r) => r.issues);

const repositories = ["acme/api", "acme/web"].map((fullName) => {
  const rows = reviews.filter((r) => r.repo === fullName);
  return {
    id: fullName.replace("/", "-"),
    name: fullName.split("/")[1],
    fullName,
    private: false,
    pullRequestCount: rows.length,
    totalIssues: rows.reduce((n, r) => n + r.issueCount, 0),
    lastReviewedAt: rows[0].createdAt,
    lastReviewIssueCount: rows[0].issueCount,
    status: "active",
  };
});

const team = ["priya-demo", "sam-demo"].map((githubLogin) => ({
  id: githubLogin,
  githubLogin,
  avatarUrl: null,
  totalIssues: reviews.filter((r) => r.author === githubLogin).reduce((n, r) => n + r.issueCount, 0),
  topCategory: "security",
  trend: [
    { date: daysAgo(14), count: 2 },
    { date: daysAgo(7), count: 1 },
  ],
}));

const jobs = reviews.map((r, i) => ({
  id: `job-${r.prNumber}`,
  repo: r.repo,
  prNumber: r.prNumber,
  headSha: r.headSha,
  status: "completed",
  attempts: 1,
  lastError: null,
  deliveryId: null,
  createdAt: r.createdAt,
  startedAt: r.createdAt,
  completedAt: daysAgo([1, 5, 9, 16][i]),
}));

const responses: Record<string, unknown> = {
  "/auth/session": { githubLogin: "demo-user", avatarUrl: null, installationId: 1 },
  "/stats": {
    totalPRs: reviews.length,
    totalIssues: allIssues.length,
    criticalIssues: allIssues.filter((i) => i.severity === "critical").length,
    cleanPRs: 0,
    issuesByCategory: [],
    issuesBySeverity: [],
    recentReviews: reviews,
  },
  "/repositories": repositories,
  "/reviews": reviews,
  "/team": team,
  "/jobs": {
    counts: { queued: 0, processing: 0, completed: jobs.length, failed: 0, dead: 0 },
    queue: { waiting: 0, active: 0, completed: jobs.length, failed: 0, delayed: 0 },
    jobs,
  },
  "/security": { installed: true, live: { total: 0, byOutcome: { allow: 0, flag: 0, block: 0 }, recent: [] }, evalHarness: null },
  "/digest/preferences": { digestEmailEnabled: false, hasEmail: false },
};

export function demoResponse(path: string): unknown {
  const trace = path.match(/^\/jobs\/(.+)\/trace$/);
  if (trace) {
    const job = jobs.find((j) => j.id === trace[1]) ?? jobs[0];
    const events = ["fetch_diff", "injection_scan", "triage", "analyze", "post_comments"].map((step, i) => ({
      id: `${job.id}-${i}`,
      step,
      status: "success",
      startedAt: job.createdAt,
      completedAt: job.createdAt,
      durationMs: 400 + i * 650,
      attempt: 1,
      likelyRootCause: false,
      metadata: null,
    }));
    return { job, events };
  }
  return responses[path] ?? null;
}
