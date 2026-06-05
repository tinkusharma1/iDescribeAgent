import unzipper from 'unzipper';
import { Readable } from 'stream';
import path from 'path';
import { ParsedFile, parseFileContent } from './fileParser.js';

const SUPPORTED_EXTENSIONS = ['.md', '.yaml', '.yml', '.json', '.txt'];

export async function extractFromZip(buffer: Buffer): Promise<ParsedFile[]> {
  const files: ParsedFile[] = [];

  const directory = await unzipper.Open.buffer(buffer);

  for (const entry of directory.files) {
    if (entry.type === 'Directory') continue;
    
    const ext = path.extname(entry.path).toLowerCase();
    if (!SUPPORTED_EXTENSIONS.includes(ext)) continue;

    const content = await entry.buffer();
    const textContent = content.toString('utf-8');
    
    files.push(parseFileContent(entry.path, textContent));
  }

  return files;
}
