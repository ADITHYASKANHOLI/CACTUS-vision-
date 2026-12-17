import { BRAND } from "@/config/brand";

export interface GitHubCommit {
  sha: string;
  message: string;
  author: string;
  date: string;
  url: string;
}

export interface GitHubContributor {
  login: string;
  avatarUrl: string;
  htmlUrl: string;
  contributions: number;
}

export interface GitHubIssueItem {
  number: number;
  title: string;
  url: string;
  createdAt: string;
  author: string;
  isPullRequest: boolean;
}

export interface GitHubLanguageShare {
  name: string;
  bytes: number;
  percent: number;
}

export interface GitHubReleaseFirmwareLink {
  label: string;
  fileName: string;
  url: string;
  kind: "zip" | "bin";
}

export interface GitHubRelease {
  tagName: string;
  name: string;
  publishedAt: string;
  htmlUrl: string;
  isLatest: boolean;
  notesText: string;
  firmwareLinks: GitHubReleaseFirmwareLink[];
  docsUrl: string | null;
  sourceUrl: string;
  sourceReleaseOnly: boolean;
}

export interface GitHubRepoTelemetry {
  source: "live" | "cached" | "stale" | "unavailable";
  fetchedAt: string;
  fullName: string;
  htmlUrl: string;
  description: string | null;
  stars: number | null;
  forks: number | null;
  openIssuesCount: number | null;
  openIssuesList: GitHubIssueItem[];
  contributors: GitHubContributor[];
  latestCommits: GitHubCommit[];
  languages: GitHubLanguageShare[];
  releases: GitHubRelease[];
  latestRelease: GitHubRelease | null;
  licenseName: string | null;
  defaultBranch: string;
  errorMessage?: string;
}

let memoryCache: { data: GitHubRepoTelemetry; expiresAt: number } | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000;

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

function stripTagsToText(htmlOrMd: string): string {
  return htmlOrMd
    .replace(/<li[^>]*>/gi, "\n• ")
    .replace(/<\/li>/gi, "")
    .replace(/<(?:p|br|ul|ol)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, "$1")
    .replace(/\*\*/g, "")
    .replace(/`/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractUrls(raw: string): Array<{ url: string; label: string }> {
  const results: Array<{ url: string; label: string }> = [];
  const seen = new Set<string>();

  // HTML <a href="...">label</a>
  const aRe = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = aRe.exec(raw)) !== null) {
    const url = decodeHtmlEntities(m[1]).trim();
    const label = stripTagsToText(decodeHtmlEntities(m[2])).trim();
    if (!seen.has(url)) {
      seen.add(url);
      results.push({ url, label });
    }
  }

  // Markdown [label](url)
  const mdRe = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g;
  while ((m = mdRe.exec(raw)) !== null) {
    const label = m[1].trim();
    const url = m[2].trim();
    if (!seen.has(url)) {
      seen.add(url);
      results.push({ url, label });
    }
  }

  return results;
}

function classifyReleaseLinks(
  rawBody: string,
  assets: Array<{ name: string; browser_download_url: string }>,
  owner: string,
  repo: string,
  tagName: string
): {
  firmwareLinks: GitHubReleaseFirmwareLink[];
  docsUrl: string | null;
  sourceUrl: string;
  sourceReleaseOnly: boolean;
} {
  const firmwareLinks: GitHubReleaseFirmwareLink[] = [];
  const seenUrls = new Set<string>();

  // Uploaded release assets first (never source zipball/tarball)
  for (const asset of assets) {
    const lower = asset.name.toLowerCase();
    if (lower.endsWith(".zip") || lower.endsWith(".bin")) {
      seenUrls.add(asset.browser_download_url);
      firmwareLinks.push({
        label: asset.name,
        fileName: asset.name,
        url: asset.browser_download_url,
        kind: lower.endsWith(".bin") ? "bin" : "zip",
      });
    }
  }

  const embedded = extractUrls(rawBody);
  let docsUrl: string | null = null;
  let sourceUrl = `https://github.com/${owner}/${repo}/tree/${encodeURIComponent(tagName)}`;

  for (const item of embedded) {
    const lower = item.url.toLowerCase();
    if (
      (lower.includes("/raw/") || lower.includes("/releases/download/")) &&
      (lower.endsWith(".zip") || lower.endsWith(".bin")) &&
      !seenUrls.has(item.url)
    ) {
      seenUrls.add(item.url);
      const fileName = decodeURIComponent(item.url.split("/").pop() || "firmware.zip");
      firmwareLinks.push({
        label: item.label || fileName,
        fileName,
        url: item.url,
        kind: lower.endsWith(".bin") ? "bin" : "zip",
      });
    } else if (
      !docsUrl &&
      (lower.endsWith(".md") ||
        item.label.toLowerCase().includes("guide") ||
        item.label.toLowerCase().includes("doc") ||
        item.label.toLowerCase().includes("trial"))
    ) {
      docsUrl = item.url;
    } else if (lower.includes("/tree/") || item.label.toLowerCase().includes("source")) {
      sourceUrl = item.url;
    }
  }

  const plainText = stripTagsToText(rawBody).toLowerCase();
  const explicitlySourceOnly = plainText.includes("this is a source release");
  const sourceReleaseOnly = explicitlySourceOnly || firmwareLinks.length === 0;

  return {
    firmwareLinks,
    docsUrl,
    sourceUrl,
    sourceReleaseOnly,
  };
}

async function fetchReleasesFromAtom(owner: string, repo: string): Promise<GitHubRelease[]> {
  try {
    const res = await fetch(`https://github.com/${owner}/${repo}/releases.atom`, {
      headers: { "User-Agent": "CACTUS-VISION-Web-Lab" },
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const entryMatches = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];
    const releases: GitHubRelease[] = [];

    entryMatches.forEach((entry, idx) => {
      const idMatch = entry.match(/<id>([^<]+)<\/id>/);
      const updatedMatch = entry.match(/<updated>([^<]+)<\/updated>/);
      const linkMatch = entry.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/>/);
      const titleMatch = entry.match(/<title>([^<]+)<\/title>/);
      const contentMatch = entry.match(/<content[^>]*>([\s\S]*?)<\/content>/);

      const htmlUrl = linkMatch?.[1] ?? `${BRAND.githubUrl}/releases`;
      const tagFromUrl = htmlUrl.split("/tag/")[1];
      const tagFromId = idMatch?.[1]?.split("/").pop();
      const tagName = decodeURIComponent(tagFromUrl || tagFromId || `v1.${entryMatches.length - idx}`);
      const title = decodeHtmlEntities(titleMatch?.[1] ?? tagName).trim();
      const decodedHtml = decodeHtmlEntities(contentMatch?.[1] ?? "");

      const { firmwareLinks, docsUrl, sourceUrl, sourceReleaseOnly } = classifyReleaseLinks(
        decodedHtml,
        [],
        owner,
        repo,
        tagName
      );

      releases.push({
        tagName,
        name: title,
        publishedAt: updatedMatch?.[1] ?? "",
        htmlUrl,
        isLatest: idx === 0,
        notesText: stripTagsToText(decodedHtml),
        firmwareLinks,
        docsUrl,
        sourceUrl,
        sourceReleaseOnly,
      });
    });

    return releases;
  } catch {
    return [];
  }
}

async function ghFetch<T>(path: string): Promise<{ ok: boolean; status: number; data?: T }> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "CACTUS-VISION-Web-Lab",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const res = await fetch(`https://api.github.com${path}`, {
    headers,
    next: { revalidate: 300 },
  });

  if (!res.ok) {
    return { ok: false, status: res.status };
  }
  const data = (await res.json()) as T;
  return { ok: true, status: res.status, data };
}

export async function fetchGitHubTelemetry(options?: {
  forceRefresh?: boolean;
}): Promise<GitHubRepoTelemetry> {
  const now = Date.now();
  if (!options?.forceRefresh && memoryCache && now < memoryCache.expiresAt) {
    return memoryCache.data;
  }

  const owner = BRAND.githubOwner;
  const repo = BRAND.githubRepo;
  const base = `/repos/${owner}/${repo}`;

  try {
    const [repoRes, releasesRes, commitsRes, contribRes, langRes, issuesRes] = await Promise.all([
      ghFetch<{
        full_name: string;
        html_url: string;
        description: string | null;
        stargazers_count: number;
        forks_count: number;
        open_issues_count: number;
        default_branch: string;
        license?: { name?: string } | null;
      }>(base),
      ghFetch<
        Array<{
          tag_name: string;
          name: string;
          body: string | null;
          published_at: string;
          created_at: string;
          html_url: string;
          draft: boolean;
          prerelease: boolean;
          assets?: Array<{ name: string; browser_download_url: string }>;
        }>
      >(`${base}/releases?per_page=10`),
      ghFetch<
        Array<{
          sha: string;
          html_url: string;
          commit: {
            message: string;
            author?: { name?: string; date?: string };
          };
        }>
      >(`${base}/commits?per_page=6`),
      ghFetch<
        Array<{
          login: string;
          avatar_url: string;
          html_url: string;
          contributions: number;
        }>
      >(`${base}/contributors?per_page=12`),
      ghFetch<Record<string, number>>(`${base}/languages`),
      ghFetch<
        Array<{
          number: number;
          title: string;
          html_url: string;
          created_at: string;
          user?: { login?: string };
          pull_request?: unknown;
        }>
      >(`${base}/issues?state=open&per_page=10`),
    ]);

    // Parse published releases (REST primary, Atom feed resilient fallback)
    let releases: GitHubRelease[] = [];
    if (releasesRes.ok && Array.isArray(releasesRes.data) && releasesRes.data.length > 0) {
      const published = releasesRes.data.filter((r) => !r.draft);
      releases = published.map((r, idx) => {
        const rawBody = r.body || "";
        const { firmwareLinks, docsUrl, sourceUrl, sourceReleaseOnly } = classifyReleaseLinks(
          rawBody,
          r.assets || [],
          owner,
          repo,
          r.tag_name
        );
        return {
          tagName: r.tag_name,
          name: r.name || r.tag_name,
          publishedAt: r.published_at || r.created_at || "",
          htmlUrl: r.html_url,
          isLatest: idx === 0 && !r.prerelease,
          notesText: stripTagsToText(rawBody),
          firmwareLinks,
          docsUrl,
          sourceUrl,
          sourceReleaseOnly,
        };
      });
    } else {
      releases = await fetchReleasesFromAtom(owner, repo);
    }

    if (!repoRes.ok || !repoRes.data) {
      // If REST quota rate-limited, merge live Atom releases into cached telemetry if available!
      if (memoryCache) {
        return {
          ...memoryCache.data,
          releases: releases.length > 0 ? releases : memoryCache.data.releases,
          latestRelease:
            releases.length > 0
              ? releases[0]
              : memoryCache.data.latestRelease,
          source: "stale",
          errorMessage: `GitHub REST API HTTP ${repoRes.status} — showing cached stats${releases.length ? " + live release feed" : ""}.`,
        };
      }

      return {
        source: "unavailable",
        fetchedAt: new Date().toISOString(),
        fullName: `${owner}/${repo}`,
        htmlUrl: BRAND.githubUrl,
        description: null,
        stars: null,
        forks: null,
        openIssuesCount: null,
        openIssuesList: [],
        contributors: [],
        latestCommits: [],
        languages: [],
        releases,
        latestRelease: releases[0] ?? null,
        licenseName: "MIT License",
        defaultBranch: "main",
        errorMessage: `GitHub REST API HTTP ${repoRes.status}`,
      };
    }

    const langObj = langRes.ok && langRes.data ? langRes.data : {};
    const totalBytes = Object.values(langObj).reduce((acc, n) => acc + n, 0);
    const languages: GitHubLanguageShare[] = Object.entries(langObj)
      .map(([name, bytes]) => ({
        name,
        bytes,
        percent: totalBytes > 0 ? Math.round((bytes / totalBytes) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.bytes - a.bytes);

    const openItems = (issuesRes.ok && issuesRes.data ? issuesRes.data : []).map((item) => ({
      number: item.number,
      title: item.title,
      url: item.html_url,
      createdAt: item.created_at,
      author: item.user?.login ?? "unknown",
      isPullRequest: Boolean(item.pull_request),
    }));

    const pureIssuesCount = openItems.filter((i) => !i.isPullRequest).length;

    const payload: GitHubRepoTelemetry = {
      source: "live",
      fetchedAt: new Date().toISOString(),
      fullName: repoRes.data.full_name,
      htmlUrl: repoRes.data.html_url,
      description: repoRes.data.description,
      stars: repoRes.data.stargazers_count,
      forks: repoRes.data.forks_count,
      openIssuesCount: issuesRes.ok ? pureIssuesCount : repoRes.data.open_issues_count,
      openIssuesList: openItems.slice(0, 6),
      contributors: (contribRes.ok && contribRes.data ? contribRes.data : []).map((c) => ({
        login: c.login,
        avatarUrl: c.avatar_url,
        htmlUrl: c.html_url,
        contributions: c.contributions,
      })),
      latestCommits: (commitsRes.ok && commitsRes.data ? commitsRes.data : []).map((c) => ({
        sha: c.sha.slice(0, 7),
        message: c.commit.message.split("\n")[0],
        author: c.commit.author?.name ?? "Unknown",
        date: c.commit.author?.date ?? "",
        url: c.html_url,
      })),
      languages,
      releases,
      latestRelease: releases[0] ?? null,
      licenseName: repoRes.data.license?.name ?? "MIT License",
      defaultBranch: repoRes.data.default_branch || "main",
    };

    memoryCache = { data: payload, expiresAt: now + CACHE_TTL_MS };
    return payload;
  } catch (err) {
    const atomReleases = await fetchReleasesFromAtom(owner, repo);
    if (memoryCache) {
      return {
        ...memoryCache.data,
        releases: atomReleases.length > 0 ? atomReleases : memoryCache.data.releases,
        latestRelease: atomReleases[0] ?? memoryCache.data.latestRelease,
        source: "stale",
        errorMessage: err instanceof Error ? err.message : "Live GitHub API unreachable",
      };
    }

    return {
      source: "unavailable",
      fetchedAt: new Date().toISOString(),
      fullName: `${owner}/${repo}`,
      htmlUrl: BRAND.githubUrl,
      description: null,
      stars: null,
      forks: null,
      openIssuesCount: null,
      openIssuesList: [],
      contributors: [],
      latestCommits: [],
      languages: [],
      releases: atomReleases,
      latestRelease: atomReleases[0] ?? null,
      licenseName: "MIT License",
      defaultBranch: "main",
      errorMessage: err instanceof Error ? err.message : "GitHub API unavailable",
    };
  }
}
