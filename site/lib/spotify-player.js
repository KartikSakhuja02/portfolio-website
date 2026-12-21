import * as Sound from './sound.js';

const SCOPES='streaming user-read-private user-read-email user-modify-playback-state';
const b64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const random=()=>b64(crypto.getRandomValues(new Uint8Array(48)));
let sdkPromise=null;
function sdk(){
  if(window.Spotify?.Player)return Promise.resolve(window.Spotify);
  return sdkPromise ||= new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{sdkPromise=null;reject(new Error('Spotify player took too long to load.'));},15000);
    window.onSpotifyWebPlaybackSDKReady=()=>{clearTimeout(timer);resolve(window.Spotify);};
    const script=document.createElement('script');script.src='https://sdk.scdn.co/spotify-player.js';script.async=true;
    script.onerror=()=>{clearTimeout(timer);sdkPromise=null;reject(new Error('Spotify player could not load.'));};document.head.append(script);
  });
}
function authorize(clientId){
  const popup=window.open('about:blank','kartik-spotify-connect','popup,width=480,height=700');
  if(!popup)return Promise.reject(new Error('Allow the Spotify sign-in popup, then try again.'));
  const verifier=random(),state=random(),redirectUri=location.origin+'/spotify-callback';
  return new Promise((resolve,reject)=>{
    const cleanup=()=>{removeEventListener('message',receive);clearTimeout(timer);clearInterval(closed);};
    const fail=message=>{cleanup();try{popup.close();}catch{}reject(new Error(message));};
    async function receive(event){
      const d=event.data;
      if(event.origin!==location.origin||event.source!==popup||d?.type!=='kartik-spotify-auth'||d.state!==state)return;
      cleanup();try{popup.close();}catch{}
      if(d.error||!d.code){reject(new Error('Spotify sign-in was cancelled.'));return;}
      try{
        const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,grant_type:'authorization_code',code:d.code,redirect_uri:redirectUri,code_verifier:verifier})});
        if(!r.ok)throw new Error('Spotify sign-in could not be completed. Check the application redirect URI.');
        const data=await r.json();resolve(data);
      }catch(error){reject(error);}
    }
    addEventListener('message',receive);
    const timer=setTimeout(()=>fail('Spotify sign-in timed out. Try again.'),180000);
    const closed=setInterval(()=>{if(popup.closed)fail('Spotify sign-in was cancelled.');},500);
    crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)).then(hash=>{
      const url=new URL('https://accounts.spotify.com/authorize');url.search=new URLSearchParams({client_id:clientId,response_type:'code',redirect_uri:redirectUri,scope:SCOPES,state,code_challenge_method:'S256',code_challenge:b64(new Uint8Array(hash))});popup.location.replace(url.href);
    }).catch(()=>fail('A secure browser connection is required for Spotify sign-in.'));
  });
}

export async function connectSpotify({clientId,playlistId,onUpdate,onError}) {
  let token=await authorize(clientId),expires=Date.now()+token.expires_in*1000,refreshing=null,player=null,destroyed=false,device=null,pending=null,started=false;
  const getToken=async()=>{
    if(destroyed)throw new Error('Spotify is disconnected.');
    if(Date.now()<expires-30000)return token.access_token;
    return refreshing ||= (async()=>{
      const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,grant_type:'refresh_token',refresh_token:token.refresh_token})});
      if(!r.ok)throw new Error('Spotify session expired. Connect again.');
      const data=await r.json();token={...token,...data};expires=Date.now()+data.expires_in*1000;return token.access_token;
    })().finally(()=>{refreshing=null;});
  };
  async function playEntity(){
    player.activateElement?.();
    const uri=pending||`spotify:playlist:${playlistId}`;
    const body=uri.startsWith('spotify:track:')?{uris:[uri]}:{context_uri:uri};
    const r=await fetch('https://api.spotify.com/v1/me/player/play?device_id='+encodeURIComponent(device),{method:'PUT',headers:{Authorization:'Bearer '+await getToken(),'Content-Type':'application/json'},body:JSON.stringify(body)});
    if(!r.ok)throw new Error(r.status===403?'Spotify Premium and permission to use this app are required.':'Spotify could not start playback. Try Play again.');
    pending=null;started=true;
  }
  function report(action){Promise.resolve().then(action).catch(error=>onError?.(error));}
  function destroy(){destroyed=true;player?.disconnect();token=null;pending=null;}
  try{
    const Spotify=await sdk();
    player=new Spotify.Player({name:'Kartik’s portfolio',getOAuthToken:callback=>getToken().then(callback).catch(error=>onError?.(error)),volume:Sound.isMuted()?0:Sound.getVolume()});
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('Spotify device could not connect. Check protected-content support.')),20000);
      player.addListener('ready',({device_id})=>{clearTimeout(timer);device=device_id;resolve();});
      player.addListener('not_ready',()=>{device=null;onError?.(new Error('Spotify disconnected. Connect again.'));});
      for(const event of ['initialization_error','authentication_error','account_error'])player.addListener(event,()=>{clearTimeout(timer);reject(new Error(event==='account_error'?'A Spotify Premium account is required for this player.':'Spotify connection failed. Sign in again and check protected-content support.'));});
      player.addListener('playback_error',({message})=>onError?.(new Error(message||'Spotify playback failed.')));
      player.addListener('autoplay_failed',()=>onError?.(new Error('Press Play to allow Spotify playback.')));
      player.addListener('player_state_changed',state=>{
        if(!state)return;started=true;
        const track=state.track_window?.current_track;
        onUpdate({isPaused:state.paused,isBuffering:!!state.loading,position:state.position,duration:state.duration,track:track?{uri:track.uri,title:track.name,artists:track.artists?.map(a=>a.name).join(', '),ms:state.duration}:null});
      });
      player.connect().then(ok=>{if(!ok){clearTimeout(timer);reject(new Error('Spotify device could not connect.'));}}).catch(error=>{clearTimeout(timer);reject(error);});
    });
    return {
      setVolume:value=>player.setVolume(Math.max(0,Math.min(1,value))),
      togglePlay(){player.activateElement?.();report(()=>!started||pending?playEntity():player.togglePlay());},
      play(){player.activateElement?.();report(()=>!started||pending?playEntity():player.resume());},
      resume(){this.play();},pause(){report(()=>player.pause());},
      seek(seconds){report(()=>player.seek(seconds*1000));},loadUri(uri){pending=uri;},destroy,
    };
  }catch(error){destroy();throw error;}
}
