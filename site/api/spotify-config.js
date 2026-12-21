import { send, methodNotAllowed } from './_lib/http.js';

// Only the public application identifier is sent to the browser. PKCE does not
// use a Client Secret. Access and refresh tokens remain in the listener's memory.
export default function handler(req,res) {
  if(req.method!=='GET')return methodNotAllowed(res,['GET']);
  const raw=String(process.env.SPOTIFY_CLIENT_ID||'').trim();
  const clientId=/^[a-f0-9]{32}$/i.test(raw)?raw:'';
  send(res,200,{clientId,configured:!!clientId});
}
