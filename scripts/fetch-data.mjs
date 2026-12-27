// Refreshes src/data/live.json with public GitHub and Stack Overflow data.
// Each source is merged independently: on failure the previous snapshot is kept,
// so a flaky API never breaks the build.
import { readFile, writeFile } from 'node:fs/promises';

const OUTPUT_FILE = new URL('../src/data/live.json', import.meta.url);
const GITHUB_USER = 'shadowsheep1';
const STACKOVERFLOW_USER_ID = '4677951';
const TRACKED_REPOS = [
  'pagopa/io-app',
  'pagopa/io-cgn',
  'pagopa/io-cdc',
  'pagopa/io-ipatente',
  'shadowsheep1/IRunOn16KPageSizeOS',
  'shadowsheep1/animal-sounds',
  'shadowsheep1/RecyclerViewSwipeHelper',
  'shadowsheep1/android-camera2-api-face-recon',
];
const githubToken = process.env.GITHUB_TOKEN;

async function getJson(url, options = {}) {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.json();
}

function githubHeaders() {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'portfolio-build' };
  if (githubToken) headers.Authorization = `Bearer ${githubToken}`;
  return headers;
}

function decodeHtmlEntities(text) {
  return text
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

async function fetchGithubActivity() {
  if (!githubToken) throw new Error('GITHUB_TOKEN not set, GraphQL requires authentication');
  const to = new Date();
  const from = new Date(to);
  from.setFullYear(to.getFullYear() - 1);
  const query = `query($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalPullRequestContributions
        totalPullRequestReviewContributions
        contributionCalendar { totalContributions }
      }
    }
  }`;
  const body = await getJson('https://api.github.com/graphql', {
    method: 'POST',
    headers: githubHeaders(),
    body: JSON.stringify({ query, variables: { login: GITHUB_USER, from: from.toISOString(), to: to.toISOString() } }),
  });
  if (body.errors) throw new Error(JSON.stringify(body.errors));
  const collection = body.data.user.contributionsCollection;
  return {
    contributions: collection.contributionCalendar.totalContributions,
    commits: collection.totalCommitContributions,
    pullRequests: collection.totalPullRequestContributions,
    reviews: collection.totalPullRequestReviewContributions,
  };
}

async function fetchRepoStars() {
  const entries = await Promise.all(
    TRACKED_REPOS.map(async (repo) => {
      const data = await getJson(`https://api.github.com/repos/${repo}`, { headers: githubHeaders() });
      return [repo, data.stargazers_count];
    }),
  );
  return Object.fromEntries(entries);
}

async function fetchStackOverflow() {
  const api = 'https://api.stackexchange.com/2.3';
  const site = 'site=stackoverflow';
  const [userData, tagsData, answersData] = await Promise.all([
    getJson(`${api}/users/${STACKOVERFLOW_USER_ID}?${site}`),
    getJson(`${api}/users/${STACKOVERFLOW_USER_ID}/top-tags?${site}&pagesize=8`),
    getJson(`${api}/users/${STACKOVERFLOW_USER_ID}/answers?${site}&sort=votes&pagesize=4`),
  ]);
  const user = userData.items[0];
  const answers = answersData.items;
  const questionIds = answers.map((answer) => answer.question_id).join(';');
  const questionsData = await getJson(`${api}/questions/${questionIds}?${site}`);
  const questionsById = new Map(questionsData.items.map((question) => [question.question_id, question]));

  return {
    reputation: user.reputation,
    badges: user.badge_counts,
    topTags: tagsData.items.map((tag) => ({ name: tag.tag_name, score: tag.answer_score })),
    topAnswers: answers.map((answer) => {
      const question = questionsById.get(answer.question_id);
      return {
        title: decodeHtmlEntities(question?.title ?? 'Answer'),
        score: answer.score,
        views: question?.view_count ?? 0,
        link: `https://stackoverflow.com/a/${answer.answer_id}`,
      };
    }),
  };
}

async function main() {
  const previous = JSON.parse(await readFile(OUTPUT_FILE, 'utf8').catch(() => '{}'));
  const next = { ...previous, github: { ...previous.github } };
  const sources = [
    ['GitHub activity', fetchGithubActivity, (data) => (next.github.activity = data)],
    ['GitHub stars', fetchRepoStars, (data) => (next.github.stars = data)],
    ['Stack Overflow', fetchStackOverflow, (data) => (next.stackOverflow = data)],
  ];

  let updatedSources = 0;
  for (const [label, fetchSource, apply] of sources) {
    try {
      apply(await fetchSource());
      updatedSources += 1;
      console.log(`✓ ${label}`);
    } catch (error) {
      console.warn(`⚠ ${label} kept from previous snapshot: ${error.message}`);
    }
  }

  if (updatedSources > 0) next.generatedAt = new Date().toISOString();
  await writeFile(OUTPUT_FILE, `${JSON.stringify(next, null, 2)}\n`);
}

await main();
