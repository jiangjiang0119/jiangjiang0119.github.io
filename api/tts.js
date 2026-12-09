module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Max-Age', '86400');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      message: '池衿宴 & 绛绛 · 专属语音中转通道已就绪'
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ code: 405, message: '仅支持 POST 请求' });
  }

  try {
    let payload = req.body;
    if (Buffer.isBuffer(payload)) {
      payload = payload.toString('utf8');
    }
    if (typeof payload === 'string') {
      payload = JSON.parse(payload);
    }
    if (!payload || typeof payload !== 'object') {
      return res.status(400).json({ code: 400, message: '请求内容为空或格式不正确' });
    }

    const bodyToken = payload.app && payload.app.token ? String(payload.app.token).trim() : '';
    let authHeader = req.headers['authorization'] || '';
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

    const text = await upstreamResp.text();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(upstreamResp.status).send(text);
  } catch (err) {
    return res.status(500).json({
      code: 500,
      message: '语音中转请求失败: ' + (err && err.message ? err.message : String(err))
    });
  }
};
