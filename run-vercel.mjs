import http from 'http';
import app from './api/index.ts';

const server = http.createServer(app);
server.listen(3001, () => {
  console.log('Server listening on 3001');
});
