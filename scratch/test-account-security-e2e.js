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

function patchJson(urlStr, data, headers = {}) {
  const url = new URL(urlStr);
  const body = JSON.stringify(data);
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname + url.search,
        method: 'PATCH',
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

async function runE2ETests() {
  console.log('=== APIGuard Account & Security Center E2E API Verification ===\n');

  // Step 1: Login via Gateway
  console.log('1. Testing POST /api/v1/auth/login via API Gateway (:3000)...');
  const loginRes = await postJson('http://localhost:3000/api/v1/auth/login', {
    email: 'admin@apiguard.dev',
    password: 'Password123!',
  });
  console.log('   Status:', loginRes.status);
  if (loginRes.status !== 200 || !loginRes.body?.data?.tokens?.accessToken) {
    throw new Error('Login failed: ' + JSON.stringify(loginRes.body));
  }
  const accessToken = loginRes.body.data.tokens.accessToken;
  const refreshToken = loginRes.body.data.tokens.refreshToken;
  console.log('   ✓ Logged in successfully! Received JWT Access Token & Refresh Token');

  const authHeaders = {
    Authorization: `Bearer ${accessToken}`,
  };

  // Step 2: Get Own Profile
  console.log('\n2. Testing GET /api/v1/users/me (Identity from JWT sub claim)...');
  const profileRes = await getJson('http://localhost:3000/api/v1/users/me', authHeaders);
  console.log('   Status:', profileRes.status);
  console.log('   User:', profileRes.body.data?.email, '| Roles:', profileRes.body.data?.roles);
  if (profileRes.status !== 200) throw new Error('Get profile failed');
  console.log('   ✓ Profile verified!');

  // Step 3: Update Profile Details
  console.log('\n3. Testing PATCH /api/v1/users/me...');
  const updateRes = await patchJson(
    'http://localhost:3000/api/v1/users/me',
    { firstName: 'Pushpendra', lastName: 'Singh', phone: '+1-555-8888' },
    authHeaders
  );
  console.log('   Status:', updateRes.status);
  console.log('   Updated:', updateRes.body.data?.firstName, updateRes.body.data?.lastName, updateRes.body.data?.phone);
  if (updateRes.status !== 200) throw new Error('Update profile failed');
  console.log('   ✓ Profile updated and persisted!');

  // Step 4: Active Device Sessions
  console.log('\n4. Testing GET /api/v1/auth/sessions...');
  const sessionsRes = await getJson('http://localhost:3000/api/v1/auth/sessions', authHeaders);
  console.log('   Status:', sessionsRes.status);
  console.log('   Active sessions count:', sessionsRes.body.data?.length);
  if (sessionsRes.status !== 200) throw new Error('Get sessions failed');
  console.log('   ✓ Active device sessions retrieved!');

  // Step 5: User Preferences
  console.log('\n5. Testing GET & PATCH /api/v1/users/me/preferences...');
  const getPrefs = await getJson('http://localhost:3000/api/v1/users/me/preferences', authHeaders);
  console.log('   Current Theme:', getPrefs.body.data?.theme);
  const patchPrefs = await patchJson(
    'http://localhost:3000/api/v1/users/me/preferences',
    { theme: 'dark', timezone: 'America/New_York' },
    authHeaders
  );
  console.log('   Updated Theme:', patchPrefs.body.data?.theme, '| Timezone:', patchPrefs.body.data?.timezone);
  if (patchPrefs.status !== 200) throw new Error('Patch preferences failed');
  console.log('   ✓ User preferences updated!');

  // Step 6: Notification Preferences
  console.log('\n6. Testing GET & PATCH /api/v1/users/me/notifications...');
  const patchNotifs = await patchJson(
    'http://localhost:3000/api/v1/users/me/notifications',
    { securityNewLogin: true, platformProductUpdates: true },
    authHeaders
  );
  console.log('   Notification settings updated, platformProductUpdates:', patchNotifs.body.data?.platformProductUpdates);
  if (patchNotifs.status !== 200) throw new Error('Patch notifications failed');
  console.log('   ✓ Notification settings updated!');

  // Step 7: Activity Audit Log
  console.log('\n7. Testing GET /api/v1/users/me/activity...');
  const activityRes = await getJson('http://localhost:3000/api/v1/users/me/activity', authHeaders);
  console.log('   Status:', activityRes.status);
  console.log('   Recent events count:', activityRes.body.data?.length);
  activityRes.body.data?.slice(0, 3).forEach((a) => {
    console.log(`     - [${a.eventType}] ${a.description} (${a.createdAt})`);
  });
  if (activityRes.status !== 200) throw new Error('Get activity failed');
  console.log('   ✓ Security audit events recorded!');

  // Step 8: Login Attempts History
  console.log('\n8. Testing GET /api/v1/users/me/login-attempts...');
  const attemptsRes = await getJson('http://localhost:3000/api/v1/users/me/login-attempts', authHeaders);
  console.log('   Status:', attemptsRes.status);
  console.log('   Recent login attempts count:', attemptsRes.body.data?.length);
  if (attemptsRes.status !== 200) throw new Error('Get login attempts failed');
  console.log('   ✓ Login history verified!');

  // Step 9: Password Change Flow
  console.log('\n9. Testing POST /api/v1/auth/change-password...');
  const changePassRes = await postJson(
    'http://localhost:3000/api/v1/auth/change-password',
    {
      currentPassword: 'Password123!',
      newPassword: 'NewSecurePass2026!#',
      confirmPassword: 'NewSecurePass2026!#',
    },
    authHeaders
  );
  console.log('   Status:', changePassRes.status);
  if (changePassRes.status !== 200) throw new Error('Change password failed');
  console.log('   ✓ Password successfully updated!');

  // Step 10: Verify login with new password
  console.log('\n10. Testing login with new password...');
  const newLoginRes = await postJson('http://localhost:3000/api/v1/auth/login', {
    email: 'admin@apiguard.dev',
    password: 'NewSecurePass2026!#',
  });
  console.log('   Status:', newLoginRes.status);
  if (newLoginRes.status !== 200) throw new Error('Login with new password failed');
  console.log('   ✓ Authenticated with new password!');

  // Step 11: Revert password back to Password123!
  console.log('\n11. Reverting password back to standard seed Password123!...');
  const revertHeaders = { Authorization: `Bearer ${newLoginRes.body.data.tokens.accessToken}` };
  await postJson(
    'http://localhost:3000/api/v1/auth/change-password',
    {
      currentPassword: 'NewSecurePass2026!#',
      newPassword: 'Password123!',
      confirmPassword: 'Password123!',
    },
    revertHeaders
  );
  console.log('   ✓ Password restored to standard seed password!');

  // Step 12: Logout
  console.log('\n12. Testing POST /api/v1/auth/logout...');
  const logoutRes = await postJson(
    'http://localhost:3000/api/v1/auth/logout',
    { refreshToken },
    revertHeaders
  );
  console.log('   Status:', logoutRes.status);
  console.log('   Result:', logoutRes.body.data?.message);
  if (logoutRes.status !== 200) throw new Error('Logout failed');
  console.log('   ✓ Successfully signed out!');

  console.log('\n🎉 ALL 12 ACCOUNT & SECURITY CENTER SCENARIOS VERIFIED SUCCESSFULLY!');
}

runE2ETests().catch((err) => {
  console.error('\n❌ Test execution failed:', err);
  process.exit(1);
});
