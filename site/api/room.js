// Keep provider requests independent and shared between visitors on the EC2 process.
const WEATHER = 'https://api.open-meteo.com/v1/forecast?latitude=18.52&longitude=73.86&current=rain,showers,temperature_2m,weather_code&daily=sunrise,sunset&timezone=Asia%2FKolkata&forecast_days=1';
const OWNER = 'KartikSakhuja02';
const MINUTE = 60000;

function cached(load, ttl) {
  let pending, value = null, next = 0;
  return () => {
    if (Date.now() < next) return value;
    return pending ??= load().then(data => {
      next = Date.now() + ttl;
      return value = data;
    }).catch(() => {
      next = Date.now() + 2 * MINUTE;
      return value = null;
    }).finally(() => { pending = null; });
  };
}

async function json(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(4500), headers: { 'User-Agent': 'Kartik-Portfolio' } });
  if (!res.ok) throw Error('Provider unavailable');
  return res.json();
}

const weather = cached(async () => {
  const {current, daily} = await json(WEATHER);
  const {temperature_2m, rain, showers, weather_code} = current;
  if (![temperature_2m, rain, showers, weather_code].every(Number.isFinite)) throw Error('Incomplete weather');
  return {
    temperature: Math.round(temperature_2m),
    raining: rain + showers > 0 || [51,53,55,56,57,61,63,65,66,67,80,81,82].includes(weather_code),
    sunrise: daily.sunrise[0].slice(11,16), sunset: daily.sunset[0].slice(11,16),
  };
}, 15 * MINUTE);

const projects = cached(async () => {
  const repos = await json('https://api.github.com/users/' + OWNER + '/repos?type=owner&sort=created&direction=desc&per_page=100');
  return repos.filter(repo => !repo.fork && !repo.private && !repo.archived && repo.size > 0 &&
      repo.name.toLowerCase() !== OWNER.toLowerCase() && /^[\w.-]+$/.test(repo.name))
    .map(({id, name, created_at}) => ({id, name, created: Date.parse(created_at)}));
}, 5 * MINUTE);

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({error:'method_not_allowed'});
  const [conditions, repos] = await Promise.all([weather(), projects()]);
  res.setHeader('Cache-Control', 'public, max-age=60');
  res.json({weather:conditions, projects:repos});
}
