const params=new URLSearchParams(location.search);
const message={type:'kartik-spotify-auth',code:params.get('code'),state:params.get('state'),error:params.get('error')};
history.replaceState(null,'',location.pathname);
if(window.opener){
  window.opener.postMessage(message,location.origin);
  document.getElementById('status').textContent='You can close this window and return to the portfolio.';
  window.close();
}else document.getElementById('status').textContent='Open the portfolio and choose Connect Spotify to start a new connection.';
