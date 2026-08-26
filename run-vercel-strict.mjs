process.env.VERCEL = "1";
import http from 'http';
import app from './api/index.ts';

const server = http.createServer(app);
server.listen(3002, () => {
  console.log('Server listening on 3002');
});
