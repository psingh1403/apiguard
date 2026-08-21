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

function deleteJson(urlStr, headers = {}) {
  const url = new URL(urlStr);
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname + url.search,
        method: 'DELETE',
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

async function runAvatarTests() {
  console.log('=== Testing User Avatar Upload / Update / Remove Endpoints ===\n');

  // Step 1: Login
  console.log('1. Logging in to get access token...');
  const loginRes = await postJson('http://localhost:3000/api/v1/auth/login', {
    email: 'admin@apiguard.dev',
    password: 'Password123!',
  });
  const token = loginRes.body?.data?.tokens?.accessToken;
  if (!token) throw new Error('Failed to login: ' + JSON.stringify(loginRes.body));
  const headers = { Authorization: `Bearer ${token}` };
  console.log('   ✓ Logged in successfully');

  // Step 2: Upload Avatar
  console.log('\n2. Testing POST /api/v1/users/me/avatar...');
  const dummyAvatarBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const uploadRes = await postJson(
    'http://localhost:3000/api/v1/users/me/avatar',
    { avatar: dummyAvatarBase64 },
    headers
  );
  console.log('   Status:', uploadRes.status);
  console.log('   Avatar set in response:', uploadRes.body?.data?.avatarUrl?.substring(0, 30) + '...');
  if (uploadRes.status !== 200 || !uploadRes.body?.data?.avatarUrl) {
    throw new Error('Avatar upload failed');
  }
  console.log('   ✓ Avatar uploaded and returned!');

  // Step 3: Verify Profile retains Avatar
  console.log('\n3. Testing GET /api/v1/users/me...');
  const profileRes = await getJson('http://localhost:3000/api/v1/users/me', headers);
  console.log('   Status:', profileRes.status);
  console.log('   Profile avatarUrl:', profileRes.body?.data?.avatarUrl?.substring(0, 30) + '...');
  if (!profileRes.body?.data?.avatarUrl) throw new Error('Profile did not return avatarUrl');
  console.log('   ✓ Profile persisted avatar successfully!');

  // Step 4: Remove Avatar
  console.log('\n4. Testing DELETE /api/v1/users/me/avatar...');
  const removeRes = await deleteJson('http://localhost:3000/api/v1/users/me/avatar', headers);
  console.log('   Status:', removeRes.status);
  console.log('   Avatar after remove:', removeRes.body?.data?.avatarUrl);
  if (removeRes.status !== 200 || removeRes.body?.data?.avatarUrl !== null) {
    throw new Error('Avatar remove failed');
  }
  console.log('   ✓ Avatar removed successfully!');

  // Step 5: Verify Profile has null avatarUrl
  console.log('\n5. Testing GET /api/v1/users/me after removal...');
  const finalProfile = await getJson('http://localhost:3000/api/v1/users/me', headers);
  console.log('   Final avatarUrl:', finalProfile.body?.data?.avatarUrl);
  if (finalProfile.body?.data?.avatarUrl !== null) throw new Error('Avatar was not removed');
  console.log('   ✓ Profile verified avatar is null!');

  console.log('\n🎉 ALL AVATAR UPLOAD, UPDATE, AND REMOVAL TESTS PASSED!');
}

runAvatarTests().catch((err) => {
  console.error('\n❌ Avatar test failed:', err);
  process.exit(1);
});
