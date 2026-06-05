import matter from 'gray-matter';
import yaml from 'js-yaml';
import path from 'path';

export interface ParsedFile {
  path: string;
  name: string;
  content: string;
  type: 'markdown' | 'yaml' | 'json' | 'text' | 'unknown';
  frontmatter?: Record<string, any>;
}

const SUPPORTED_EXTENSIONS = ['.md', '.yaml', '.yml', '.json', '.txt'];

export async function parseUploadedFiles(files: Express.Multer.File[]): Promise<ParsedFile[]> {
  const parsed: ParsedFile[] = [];

  for (const file of files) {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!SUPPORTED_EXTENSIONS.includes(ext) && !file.originalname.includes('agent')) {
      continue;
    }

    const content = file.buffer.toString('utf-8');
    const filePath = (file as any).webkitRelativePath || file.originalname;

    parsed.push(parseFileContent(filePath, content));
  }

  return parsed;
}

export function parseFileContent(filePath: string, content: string): ParsedFile {
  const ext = path.extname(filePath).toLowerCase();
  const name = path.basename(filePath);
  
  let type: ParsedFile['type'] = 'unknown';
  let frontmatter: Record<string, any> | undefined;

  switch (ext) {
    case '.md':
      type = 'markdown';
      try {
        const parsed = matter(content);
        frontmatter = parsed.data;
        content = parsed.content;
      } catch {}
      break;
    case '.yaml':
    case '.yml':
      type = 'yaml';
      try {
        frontmatter = yaml.load(content) as Record<string, any>;
      } catch {}
      break;
    case '.json':
      type = 'json';
      try {
        frontmatter = JSON.parse(content);
      } catch {}
      break;
    case '.txt':
      type = 'text';
      break;
  }

  return { path: filePath, name, content, type, frontmatter };
}
