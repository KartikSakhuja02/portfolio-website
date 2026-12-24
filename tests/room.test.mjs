import test from 'node:test';
import assert from 'node:assert/strict';
import { puneLight } from '../site/studio/room-life.js';

test('Pune lighting follows solar times and falls back to local hours', () => {
  for (const [now, expected] of [[0,'midnight'],[350,'sunrise'],[539,'sunrise'],[540,'afternoon'],[1020,'sunset'],[1170,'midnight']]) {
    assert.equal(puneLight(now), expected);
  }
  assert.equal(puneLight(540,{sunrise:'07:05',sunset:'18:00'}),'sunrise');
});

async function query(handler) {
  let result;
  await handler({method:'GET'}, {setHeader(){}, json(data){result=data;}});
  return result;
}
const forecast = {current:{rain:0,showers:0.2,weather_code:0,temperature_2m:21},daily:{sunrise:['2026-01-01T06:40'],sunset:['2026-01-01T18:20']}};

test('concurrent visits share requests and skip forks, archived and empty repos', async t => {
  const mock = t.mock.method(globalThis,'fetch', async url => {
    if (url.includes('github')) return Response.json([
      {id:1,name:'Project',size:24,created_at:'2026-01-01'},
      {id:2,name:'Fork',fork:true,size:4},
      {id:3,name:'archived',archived:true,size:30},
      {id:4,name:'empty',size:0},
      {id:5,name:'KartikSakhuja02',size:44},
    ]);
    return Response.json(forecast);
  });
  const {default:handler} = await import('../site/api/room.js');
  const results = await Promise.all(Array.from({length:12},()=>query(handler)));
  assert.equal(mock.mock.callCount(),2);
  assert.deepEqual(results[0].projects.map(p=>p.id),[1]);
  assert.equal(results[0].weather.raining,true);
});

test('weather still works if GitHub fails', async t => {
  t.mock.method(globalThis,'fetch',async url => {
    if (url.includes('github')) throw Error();
    return Response.json(forecast);
  });
  const result = await query((await import('../site/api/room.js?partial')).default);
  assert.equal(result.projects,null);
  assert.equal(result.weather.raining,true);
});
