const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400'
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/tts') {
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: CORS_HEADERS });
      }
      if (request.method === 'GET') {
        return new Response(
          JSON.stringify({ ok: true, message: '池衿宴 & 绛绛 · 专属语音中转通道已就绪 (Cloudflare)' }),
          { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' } }
        );
      }
      if (request.method !== 'POST') {
        return new Response(
          JSON.stringify({ code: 405, message: '仅支持 POST 请求' }),
          { status: 405, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' } }
        );
      }

      try {
        const rawText = await request.text();
        const payload = JSON.parse(rawText);
        const bodyToken = payload && payload.app && payload.app.token ? String(payload.app.token).trim() : '';
        let authHeader = request.headers.get('Authorization') || '';
        if (!authHeader && bodyToken) {
          authHeader = `Bearer;${bodyToken}`;
        }

        const upstreamResp = await fetch('https://openspeech.bytedance.com/api/v1/tts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': authHeader
          },
          body: JSON.stringify(payload)
        });

        const respText = await upstreamResp.text();
        return new Response(respText, {
          status: upstreamResp.status,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' }
        });
      } catch (err) {
        return new Response(
          JSON.stringify({ code: 500, message: '语音中转失败: ' + (err && err.message ? err.message : String(err)) }),
          { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' } }
        );
      }
    }

    if (env && env.ASSETS) {
      if (url.pathname === '/' || url.pathname === '/tts') {
        let resp = await env.ASSETS.fetch(new Request(new URL('/tts&chat_history.html', request.url).toString(), request));
        if (resp.status === 404) {
          resp = await env.ASSETS.fetch(new Request(new URL('/tts%26chat_history.html', request.url).toString(), request));
        }
        return resp;
      }
      return env.ASSETS.fetch(request);
    }

    return new Response('Not Found', { status: 404 });
  }
};
