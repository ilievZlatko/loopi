import request from 'supertest';

import { createTestApp, describeWithDatabase, type TestApp } from './test-app';

describeWithDatabase('the API docs', () => {
  let t: TestApp;
  const http = () => request(t.app.getHttpServer());

  beforeAll(async () => {
    t = await createTestApp({}, { apiDocs: true });
  });
  afterAll(() => t.close());

  it('serves Swagger UI at /docs', async () => {
    const res = await http().get('/docs').redirects(1);
    expect(res.status).toBe(200);
    expect(res.text).toContain('Loopi API');
  });

  it('serves the document, with Try it out pointed at the page’s own address', async () => {
    const res = await http().get('/docs/openapi.json');
    expect(res.status).toBe(200);
    expect(res.body.servers).toEqual([{ url: '/' }]);
    expect(Object.keys(res.body.paths)).toContain('/v1/health');
  });
});
