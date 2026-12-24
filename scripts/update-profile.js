
const fs = require("fs");
const path = require("path");

const USERNAME = "VedTiwari278";
const README_PATH = path.join(process.cwd(), "README.md");

const START_MARKER = "<!-- GITHUB-LIVE-START -->";
const END_MARKER = "<!-- GITHUB-LIVE-END -->";

const TOKEN = process.env.GITHUB_TOKEN;

const headers = {
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "Ved-GitHub-Profile-Updater",
};

if (TOKEN) {
  headers.Authorization = `Bearer ${TOKEN}`;
}

async function fetchGitHub(url) {
  const response = await fetch(url, { headers });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(
      `GitHub API error ${response.status}: ${error}`
    );
  }

  return response.json();
}

async function fetchAllRepositories() {
  const repositories = [];

  let page = 1;

  while (true) {
    const url =
      `https://api.github.com/users/${USERNAME}/repos` +
      `?type=owner&sort=updated&direction=desc&per_page=100&page=${page}`;

    const data = await fetchGitHub(url);

    repositories.push(...data);

    if (data.length < 100) {
      break;
    }

    page++;
  }

  return repositories;
}

function escapeHTML(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatNumber(value) {
  return new Intl.NumberFormat("en-IN").format(value || 0);
}

function formatDate(value) {
  if (!value) return "Unknown";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function badge(label, color = "0891B2") {
  return (
    `https://img.shields.io/badge/` +
    `${encodeURIComponent(label)}-${color}?style=flat-square`
  );
}

function renderMetric(value, label, color) {
  return `
    <td align="center" width="25%">
      <img src="${badge(`${formatNumber(value)}-${label}`, color)}" alt="${label}"/>
    </td>
  `;
}

function renderOverview(profile, repositories) {
  const totalStars = repositories.reduce(
    (sum, repo) => sum + repo.stargazers_count,
    0
  );

  const totalForks = repositories.reduce(
    (sum, repo) => sum + repo.forks_count,
    0
  );

  return `
<div align="center">

<table>
<tr>
${renderMetric(repositories.length, "PUBLIC REPOS", "0891B2")}
${renderMetric(profile.followers, "FOLLOWERS", "7C3AED")}
${renderMetric(totalStars, "TOTAL STARS", "D97706")}
${renderMetric(totalForks, "TOTAL FORKS", "059669")}
</tr>
</table>

<p>
<img src="https://img.shields.io/badge/PUBLIC_GISTS-${formatNumber(profile.public_gists)}-334155?style=flat-square" />
<img src="https://img.shields.io/badge/FOLLOWING-${formatNumber(profile.following)}-334155?style=flat-square" />
</p>

<p>
<strong>Last generated:</strong>
${new Date().toUTCString()}
</p>

</div>
`;
}

function renderRepositoryCard(repo) {
  const name = escapeHTML(repo.name);
  const description = escapeHTML(
    repo.description || "No description added yet."
  );

  const language = escapeHTML(repo.language || "Not specified");

  const updated = formatDate(repo.updated_at);

  const visibility = repo.fork ? "FORK" : "PUBLIC";

  return `
<td width="50%" valign="top">

<h3>
<a href="${repo.html_url}">${name}</a>
</h3>

<p>${description}</p>

<p>
<img src="${badge(language, "2563EB")}" alt="${language}"/>
<img src="${badge(`★ ${repo.stargazers_count}`, "D97706")}" alt="Stars"/>
<img src="${badge(`⑂ ${repo.forks_count}`, "059669")}" alt="Forks"/>
</p>

<p>
<sub>${visibility} · Updated ${updated}</sub>
</p>

<p>
<a href="${repo.html_url}">VIEW REPOSITORY →</a>
</p>

</td>
`;
}

function renderFeaturedRepositories(repositories) {
  const featured = [...repositories]
    .sort(
      (a, b) =>
        new Date(b.updated_at) - new Date(a.updated_at)
    )
    .slice(0, 6);

  if (!featured.length) {
    return "<p>No public repositories found.</p>";
  }

  const rows = [];

  for (let i = 0; i < featured.length; i += 2) {
    const first = renderRepositoryCard(featured[i]);
    const second = featured[i + 1]
      ? renderRepositoryCard(featured[i + 1])
      : "<td width='50%'></td>";

    rows.push(`<tr>${first}${second}</tr>`);
  }

  return `
<h3 align="center">LATEST UPDATED PROJECTS</h3>

<table width="100%">
${rows.join("\n")}
</table>
`;
}

function renderAllRepositories(repositories) {
  const sorted = [...repositories].sort(
    (a, b) =>
      new Date(b.updated_at) - new Date(a.updated_at)
  );

  const rows = sorted
    .map((repo) => {
      const name = escapeHTML(repo.name);
      const description = escapeHTML(
        repo.description || "No description"
      );
      const language = escapeHTML(repo.language || "N/A");

      return `
<tr>
<td>
<a href="${repo.html_url}"><strong>${name}</strong></a>
</td>
<td>${description}</td>
<td>${language}</td>
<td>⭐ ${repo.stargazers_count}</td>
<td>⑂ ${repo.forks_count}</td>
<td>${formatDate(repo.updated_at)}</td>
</tr>
`;
    })
    .join("\n");

  return `
<details>
<summary><strong>EXPLORE ALL ${repositories.length} PUBLIC REPOSITORIES</strong></summary>

<br/>

<table>
<thead>
<tr>
<th>Repository</th>
<th>Description</th>
<th>Language</th>
<th>Stars</th>
<th>Forks</th>
<th>Last Updated</th>
</tr>
</thead>
<tbody>
${rows}
</tbody>
</table>

</details>
`;
}

async function main() {
  console.log("Fetching GitHub profile...");

  const profile = await fetchGitHub(
    `https://api.github.com/users/${USERNAME}`
  );

  console.log("Fetching all public repositories...");

  const repositories = await fetchAllRepositories();

  console.log(`Found ${repositories.length} repositories.`);

  const overview = renderOverview(profile, repositories);

  const featured = renderFeaturedRepositories(repositories);

  const allRepositories = renderAllRepositories(repositories);

  const generatedContent = `
${overview}

---

${featured}

---

${allRepositories}
`;

  let readme = fs.readFileSync(README_PATH, "utf8");

  const startIndex = readme.indexOf(START_MARKER);
  const endIndex = readme.indexOf(END_MARKER);

  if (startIndex === -1 || endIndex === -1) {
    throw new Error(
      "README live section markers were not found."
    );
  }

  if (endIndex < startIndex) {
    throw new Error(
      "README markers are in the wrong order."
    );
  }

  const before = readme.slice(
    0,
    startIndex + START_MARKER.length
  );

  const after = readme.slice(endIndex);

  const cleanedContent = generatedContent
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join("\n");

  readme =
    before +
    "\n\n" +
    cleanedContent +
    "\n\n" +
    after;

  fs.writeFileSync(README_PATH, readme, "utf8");

  console.log("README updated successfully!");
  console.log("Total repositories:", repositories.length);
  console.log("Total stars:", repositories.reduce(
    (sum, repo) => sum + repo.stargazers_count,
    0
  ));
}

main().catch((error) => {
  console.error("Profile update failed:", error);
  process.exit(1);
});
