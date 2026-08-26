const http = require('http');
const app = require('./api/index.ts').default;

const server = http.createServer(app);
server.listen(3001, () => {
  console.log('Server listening on 3001');
});
