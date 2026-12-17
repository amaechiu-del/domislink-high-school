export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/health') {
      if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
      return new Response(request.method === 'HEAD' ? null : JSON.stringify({service:'domislink-high-school',status:'ok'}),{headers:{'content-type':'application/json','cache-control':'no-store'}});
    }
    if (url.pathname.startsWith('/api/') || url.pathname === '/api') return new Response('Not found',{status:404});
    return env.ASSETS.fetch(request);
  }
};
