import { Router, Request, Response } from 'express';
import { analyzeAgents, generateArchitectureHealth, generateArchitectureReport, inferRelationships } from '../services/openaiService.js';
import { detectAgents } from '../services/agentDetector.js';

export const analyzeRouter = Router();

analyzeRouter.post('/', async (req: Request, res: Response) => {
  try {
    const { files } = req.body;
    if (!files || !Array.isArray(files)) {
      res.status(400).json({ error: 'No files provided for analysis' });
      return;
    }

    // Step 1: Detect agents from files
    const detectedAgents = detectAgents(files);

    // Step 2: AI Analysis
    const analysis = await analyzeAgents(files, detectedAgents);

    res.json(analysis);
  } catch (error: any) {
    console.error('Analysis error:', error);
    res.status(500).json({ error: error.message || 'Analysis failed' });
  }
});

// Streaming endpoint for real-time analysis
analyzeRouter.post('/stream', async (req: Request, res: Response) => {
  try {
    const { files } = req.body;
    if (!files || !Array.isArray(files)) {
      res.status(400).json({ error: 'No files provided for analysis' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const detectedAgents = detectAgents(files);
    
    // Send initial detection results
    res.write(`data: ${JSON.stringify({ type: 'detection', data: detectedAgents })}\n\n`);

    // Analyze each agent
    const analysis = await analyzeAgents(files, detectedAgents, (progress) => {
      res.write(`data: ${JSON.stringify({ type: 'progress', data: progress })}\n\n`);
    });

    // Generate architecture health, report, and inferred relationships in parallel
    res.write(`data: ${JSON.stringify({ type: 'progress', data: { step: 'health', message: 'Analyzing architecture health...' } })}\n\n`);

    const [health, report, inferred] = await Promise.all([
      generateArchitectureHealth(analysis.agents, analysis.architecture).catch(() => undefined),
      generateArchitectureReport(analysis.agents, analysis.architecture).catch(() => undefined),
      inferRelationships(analysis.agents, analysis.architecture).catch(() => []),
    ]);

    const enrichedAnalysis = {
      ...analysis,
      architectureHealth: health,
      architectureReport: report,
      inferredRelationships: inferred,
    };

    res.write(`data: ${JSON.stringify({ type: 'complete', data: enrichedAnalysis })}\n\n`);
    res.end();
  } catch (error: any) {
    console.error('Stream analysis error:', error);
    res.write(`data: ${JSON.stringify({ type: 'error', data: error.message })}\n\n`);
    res.end();
  }
});
