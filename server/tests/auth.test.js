const request = require('supertest');
const app = require('../src/app');

// Hardcode test environment boundaries to bypass safe-crash warnings in our env config
process.env.JWT_SECRET = 'super_secret_test_key_123';
process.env.NODE_ENV = 'test';

describe('Authentication Flow Tests', () => {
  it('Should successfully register a robustly structured user', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'John Test',
        email: 'john@testing.com',
        password: 'supersecurepassword'
      });
      
    // Expected to mathematically pass
    expect(res.statusCode).toEqual(201);
    expect(res.body.data).toHaveProperty('id');
    expect(res.body.data.email).toEqual('john@testing.com');
  });

  it('Should instantly reject a registration that provides a bad email format', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Hacker',
        email: 'NotARealEmailFormat', // Fails the strict mathematical regex
        password: 'short'
      });
      
    // Expected to mathematically fail the Joi validation layer
    expect(res.statusCode).toEqual(400); 
    // The exact error message we coded in auth.validation.js
    expect(res.body.message).toMatch(/valid formatted email/); 
  });

  it('Should log a registered user in and return a flat { token, data: user } shape', async () => {
    // First register the user so there's something to log in against.
    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Login Target',
        email: 'login@testing.com',
        password: 'supersecurepassword',
      });

    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'login@testing.com',
        password: 'supersecurepassword',
      });

    expect(res.statusCode).toEqual(200);
    // Token must be at the top level — this is the contract AuthContext relies on.
    expect(typeof res.body.token).toBe('string');
    expect(res.body.token.length).toBeGreaterThan(10);
    // User should be on `data` (not `data.user`) so setUser(response.data) works.
    expect(res.body.data).toHaveProperty('email', 'login@testing.com');
    expect(res.body.data).toHaveProperty('name', 'Login Target');
  });
});
