// Kartik's public LeetCode profile. Keep this on the server because LeetCode's
// GraphQL endpoint does not allow browser requests from another origin.
import { send, methodNotAllowed, fetchT } from './_lib/http.js';

const USERNAME = 'kart11k';
const PROFILE = `https://leetcode.com/u/${USERNAME}/`;
const TTL = 15 * 60 * 1000;
const QUERY = `query KartikProfile($username: String!) {
  matchedUser(username: $username) {
    username
    profile { realName ranking userAvatar }
    submitStatsGlobal { acSubmissionNum { difficulty count submissions } }
    userCalendar { streak totalActiveDays submissionCalendar }
  }
  recentAcSubmissionList(username: $username, limit: 12) { title titleSlug timestamp }
}`;
let cache = null;
let pending = null;

const number = value => Math.max(0, Number(value) || 0);

function normalize(raw) {
  const user = raw?.data?.matchedUser;
  if (!user || user.username?.toLowerCase() !== USERNAME) throw new Error('LeetCode profile unavailable');
  const accepted = Object.fromEntries((user.submitStatsGlobal?.acSubmissionNum || [])
    .map(item => [item.difficulty, { count: number(item.count), submissions: number(item.submissions) }]));
  let activity = [];
  try {
    const days = JSON.parse(user.userCalendar?.submissionCalendar || '{}');
    activity = Object.entries(days).filter(([day, count]) => /^\d{10}$/.test(day) && number(count) > 0)
      .map(([day, count]) => ({ day: new Date(Number(day) * 1000).toISOString().slice(0, 10), count: number(count) }));
  } catch { /* The stats and recent solves can still be shown. */ }
  return {
    username: USERNAME, profileUrl: PROFILE,
    name: user.profile?.realName && user.profile.realName !== USERNAME ? user.profile.realName : 'Kartik Sakhuja',
    avatar: /^https:\/\/assets\.leetcode\.com\//.test(user.profile?.userAvatar || '') ? user.profile.userAvatar : '',
    ranking: number(user.profile?.ranking),
    solved: { total: accepted.All?.count || 0, easy: accepted.Easy?.count || 0, medium: accepted.Medium?.count || 0, hard: accepted.Hard?.count || 0 },
    acceptedSubmissions: accepted.All?.submissions || 0,
    streak: number(user.userCalendar?.streak), activeDays: number(user.userCalendar?.totalActiveDays),
    activity, recent: (raw.data.recentAcSubmissionList || []).filter(item => /^[a-z0-9-]+$/.test(item.titleSlug || ''))
      .slice(0, 12).map(item => ({ title: String(item.title || '').slice(0, 120), slug: item.titleSlug, date: new Date(number(item.timestamp) * 1000).toISOString().slice(0, 10) })),
    updatedAt: new Date().toISOString(), source: 'live',
  };
}

async function refresh() {
  const url = new URL('https://leetcode.com/graphql');
  url.searchParams.set('query', QUERY);
  url.searchParams.set('variables', JSON.stringify({ username: USERNAME }));
  const response = await fetchT(url, { headers: { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0 (compatible; KartikPortfolio/1.0)' } }, 8000);
  if (!response.ok) throw new Error(`LeetCode returned ${response.status}`);
  const data = normalize(await response.json());
  cache = { at: Date.now(), data };
  return data;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  if (cache && Date.now() - cache.at < TTL) return send(res, 200, cache.data, { 'Cache-Control': 'public, max-age=300' });
  try {
    const data = await (pending ||= refresh().finally(() => { pending = null; }));
    return send(res, 200, data, { 'Cache-Control': 'public, max-age=300' });
  } catch (error) {
    console.warn('[api/leetcode]', error.message);
    if (cache) return send(res, 200, { ...cache.data, source: 'cached' });
    return send(res, 502, { error: 'leetcode_unavailable' });
  }
}
