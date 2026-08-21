const http = require('http');

function postJson(urlStr, data, headers = {}) {
  const url = new URL(urlStr);
  const body = JSON.stringify(data);
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname + url.search,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
          ...headers,
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (c) => (raw += c));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(raw) });
          } catch {
            resolve({ status: res.statusCode, body: raw });
          }
        });
      }
    );
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

function getJson(urlStr, headers = {}) {
  const url = new URL(urlStr);
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname + url.search,
        method: 'GET',
        headers: {
          Accept: 'application/json',
          ...headers,
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (c) => (raw += c));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(raw) });
          } catch {
            resolve({ status: res.statusCode, body: raw });
          }
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

async function test() {
  console.log('Testing login response for avatarUrl:');
  const loginRes = await postJson('http://localhost:3000/api/v1/auth/login', {
    email: 'admin@apiguard.dev',
    password: 'Password123!',
  });
  console.log('Login status:', loginRes.status);
  console.log('User in login response:', {
    id: loginRes.body?.data?.user?.id,
    name: loginRes.body?.data?.user?.firstName + ' ' + loginRes.body?.data?.user?.lastName,
    avatarUrl: loginRes.body?.data?.user?.avatarUrl ? loginRes.body?.data?.user?.avatarUrl.substring(0, 30) + '...' : null,
  });

  const token = loginRes.body?.data?.tokens?.accessToken;
  const meRes = await getJson('http://localhost:3000/api/v1/auth/me', {
    Authorization: `Bearer ${token}`,
  });
  console.log('\nGET /auth/me status:', meRes.status);
  console.log('User in /auth/me response:', {
    id: meRes.body?.data?.id,
    avatarUrl: meRes.body?.data?.avatarUrl ? meRes.body?.data?.avatarUrl.substring(0, 30) + '...' : null,
  });
}

test().catch(console.error);
