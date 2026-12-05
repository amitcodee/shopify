import { createServer } from 'node:http';

// Isolated public API fixture: no database, real customer data or external writes.
const server = createServer((request, response) => {
  response.setHeader('Content-Type', 'application/json');
  if (request.url === '/health') return response.end('{}');
  if (request.url === '/api/v1/public/contact') {
    return response.end(JSON.stringify({ supportEmail: null }));
  }
  if (request.url === '/api/v1/public/plans') {
    return response.end(
      JSON.stringify([
        {
          code: 'test',
          name: 'Test plan',
          priceMonthly: 79900,
          priceYearly: 799000,
          currency: 'INR',
          trialDays: 7,
          introPrice: 9900,
          introCycles: 3,
          introUpiOnly: true,
          maxProducts: 100,
          maxStaff: 2,
          maxOrdersPerMonth: null,
          transactionFeeBps: 250,
          features: [],
        },
      ]),
    );
  }
  response.statusCode = 404;
  response.end(JSON.stringify({ type: 'about:blank', title: 'Not found', status: 404 }));
});
server.listen(4120, '127.0.0.1');
