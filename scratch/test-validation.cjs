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

async function runValidationTests() {
  console.log('=== Testing Name & Phone Validation Rules ===\n');

  // Login
  const loginRes = await postJson('http://localhost:3000/api/v1/auth/login', {
    email: 'admin@apiguard.dev',
    password: 'Password123!',
  });
  const token = loginRes.body?.data?.tokens?.accessToken;
  if (!token) throw new Error('Failed to login');
  const headers = { Authorization: `Bearer ${token}` };

  // 1. Invalid first name with numbers
  console.log('1. Testing first name with numbers (should fail)...');
  const r1 = await patchJson('http://localhost:3000/api/v1/users/me', { firstName: 'Jane123' }, headers);
  console.log('   Status:', r1.status, 'Message:', r1.body?.message);
  if (r1.status !== 400) throw new Error('Expected 400 for numbers in first name');
  console.log('   ✓ Rejected number in first name');

  // 2. Invalid first name with leading space
  console.log('2. Testing first name with leading space (should fail)...');
  const r2 = await patchJson('http://localhost:3000/api/v1/users/me', { firstName: ' Jane' }, headers);
  console.log('   Status:', r2.status, 'Message:', r2.body?.message);
  if (r2.status !== 400) throw new Error('Expected 400 for space in first name');
  console.log('   ✓ Rejected space in first name');

  // 3. Invalid first name length < 3
  console.log('3. Testing first name length < 3 (should fail)...');
  const r3 = await patchJson('http://localhost:3000/api/v1/users/me', { firstName: 'Jo' }, headers);
  console.log('   Status:', r3.status, 'Message:', r3.body?.message);
  if (r3.status !== 400) throw new Error('Expected 400 for short first name');
  console.log('   ✓ Rejected short first name');

  // 4. Invalid phone with characters
  console.log('4. Testing phone number with letters/symbols (should fail)...');
  const r4 = await patchJson('http://localhost:3000/api/v1/users/me', { phone: '+1-555-ABCD' }, headers);
  console.log('   Status:', r4.status, 'Message:', r4.body?.message);
  if (r4.status !== 400) throw new Error('Expected 400 for non-numeric phone');
  console.log('   ✓ Rejected non-numeric phone');

  // 5. Invalid phone length < 10
  console.log('5. Testing phone number length < 10 (should fail)...');
  const r5 = await patchJson('http://localhost:3000/api/v1/users/me', { phone: '1234567' }, headers);
  console.log('   Status:', r5.status, 'Message:', r5.body?.message);
  if (r5.status !== 400) throw new Error('Expected 400 for short phone number');
  console.log('   ✓ Rejected short phone number');

  // 6. Valid update
  console.log('6. Testing valid update...');
  const r6 = await patchJson(
    'http://localhost:3000/api/v1/users/me',
    { firstName: 'Pushpendra', lastName: 'Singh', phone: '9876543210' },
    headers
  );
  console.log('   Status:', r6.status, 'Updated:', r6.body?.data?.firstName, r6.body?.data?.lastName, r6.body?.data?.phone);
  if (r6.status !== 200) throw new Error('Expected 200 for valid update');
  console.log('   ✓ Valid profile update accepted');

  console.log('\n🎉 ALL VALIDATION TESTS PASSED!');
}

runValidationTests().catch((err) => {
  console.error('\n❌ Test failed:', err);
  process.exit(1);
});
