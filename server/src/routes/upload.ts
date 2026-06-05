import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import { parseUploadedFiles } from '../services/fileParser.js';
import { extractFromZip } from '../services/zipExtractor.js';

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }
});

export const uploadRouter = Router();

// Multer error handler
function handleMulterError(err: any, req: Request, res: Response, next: NextFunction) {
  if (err instanceof multer.MulterError) {
    res.status(400).json({ error: `Upload error: ${err.message}` });
    return;
  }
  if (err) {
    res.status(500).json({ error: err.message || 'Upload failed' });
    return;
  }
  next();
}

// Upload multiple files (folder upload) - accept any field name
uploadRouter.post('/files', upload.any(), handleMulterError, async (req: Request, res: Response) => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      res.status(400).json({ error: 'No files uploaded' });
      return;
    }

    const parsedFiles = await parseUploadedFiles(files);
    res.json({ files: parsedFiles });
  } catch (error: any) {
    console.error('Upload error:', error);
    res.status(500).json({ error: error.message || 'Upload failed' });
  }
});

// Upload ZIP file
uploadRouter.post('/zip', upload.single('file'), async (req: Request, res: Response) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }

    const parsedFiles = await extractFromZip(file.buffer);
    res.json({ files: parsedFiles });
  } catch (error: any) {
    console.error('ZIP upload error:', error);
    res.status(500).json({ error: error.message || 'ZIP extraction failed' });
  }
});

// Upload raw content (paste/drag)
uploadRouter.post('/content', async (req: Request, res: Response) => {
  try {
    const { files } = req.body;
    if (!files || !Array.isArray(files)) {
      res.status(400).json({ error: 'No files provided' });
      return;
    }

    res.json({ files });
  } catch (error: any) {
    console.error('Content upload error:', error);
    res.status(500).json({ error: error.message || 'Content processing failed' });
  }
});
