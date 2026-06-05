import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const clientDir = path.resolve(__dirname, 'client');
const serverDir = path.resolve(__dirname, 'server');

// Start server
const server = spawn('node', ['--import', 'tsx', 'src/index.ts'], {
  cwd: serverDir,
  stdio: 'inherit',
  shell: true,
});

// Start client
const client = spawn('node', ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1'], {
  cwd: clientDir,
  stdio: 'inherit',
  shell: true,
});

process.on('SIGINT', () => {
  server.kill();
  client.kill();
  process.exit(0);
});

server.on('exit', (code) => {
  if (code !== 0) console.error(`Server exited with code ${code}`);
});

client.on('exit', (code) => {
  if (code !== 0) console.error(`Client exited with code ${code}`);
});
