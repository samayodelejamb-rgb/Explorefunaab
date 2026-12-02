// The login session lives in browser storage (localStorage + a cookie),
// and both are scoped to the browser "origin" — protocol + host + port.
// Opening the app at 127.0.0.1:3000 vs localhost:3000 is two different
// origins to the browser, with two separate session storages — which is
// why a login made on one "vanished" on the other. This redirects every
// loopback spelling to the canonical host so there is exactly one origin
// (and therefore one session) no matter how the app was opened.
//
// Deliberately an inline parse-time script, NOT a useEffect: it runs
// before React hydrates, so the redirect still happens even if hydration
// is interrupted (dev HMR socket failures, slow boot) — which is exactly
// when it's needed most.
const CANONICAL_HOST = "localhost";
const LOOPBACK_HOSTS = ["127.0.0.1", "[::1]", "0.0.0.0"];

const redirectScript = `(function(){try{
  var h=location.hostname;
  if(h!==${JSON.stringify(CANONICAL_HOST)}&&${JSON.stringify(LOOPBACK_HOSTS)}.indexOf(h)!==-1){
    var canonical=${JSON.stringify(CANONICAL_HOST)}+(location.port?":"+location.port:"");
    location.replace(location.href.replace(location.host,canonical));
  }
}catch(e){}})();`;

export function CanonicalHostRedirect() {
  return <script dangerouslySetInnerHTML={{ __html: redirectScript }} />;
}
