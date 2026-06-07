import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { analyzeRouter } from './routes/analyze.js';
import { uploadRouter } from './routes/upload.js';
import { projectsRouter } from './routes/projects.js';
import { versionsRouter } from './routes/versions.js';
import { repositoryRouter } from './routes/repository.js';
import { exportRouter } from './routes/export.js';
import { graphLayoutRouter } from './routes/graphLayout.js';
import { workspaceRouter } from './routes/workspace.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

app.use('/api/upload', uploadRouter);
app.use('/api/analyze', analyzeRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/versions', versionsRouter);
app.use('/api/repository', repositoryRouter);
app.use('/api/export', exportRouter);
app.use('/api/graph-layout', graphLayoutRouter);
app.use('/api/workspace', workspaceRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', apiKeySet: !!process.env.OPENAI_API_KEY });
});

// Global error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
