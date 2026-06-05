import type { ParsedFile, AgentAnalysis } from '../types';

const API_BASE = '/api';

const SUPPORTED_EXTENSIONS = ['.md', '.yaml', '.yml', '.json', '.txt'];

function isSupportedFile(name: string): boolean {
  const ext = name.toLowerCase().split('.').pop();
  return SUPPORTED_EXTENSIONS.includes(`.${ext}`);
}

export async function uploadFiles(files: File[]): Promise<ParsedFile[]> {
  // Read files in browser and send as JSON content (avoids multer field name issues)
  const parsedFiles: ParsedFile[] = [];

  for (const file of files) {
    const filePath = (file as any).webkitRelativePath || file.name;
    if (!isSupportedFile(file.name)) continue;

    try {
      const content = await file.text();
      parsedFiles.push({
        path: filePath,
        name: file.name,
        content,
        type: getFileType(file.name),
      });
    } catch {
      // Skip unreadable files
    }
  }

  if (parsedFiles.length === 0) {
    throw new Error('No supported files found (.md, .yaml, .yml, .json, .txt)');
  }

  // Send as JSON content to avoid multer issues
  const response = await fetch(`${API_BASE}/upload/content`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ files: parsedFiles }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Upload failed');
  }

  const data = await response.json();
  return data.files;
}

function getFileType(name: string): ParsedFile['type'] {
  const ext = name.toLowerCase().split('.').pop();
  switch (ext) {
    case 'md': return 'markdown';
    case 'yaml':
    case 'yml': return 'yaml';
    case 'json': return 'json';
    case 'txt': return 'text';
    default: return 'unknown';
  }
}

export async function uploadZip(file: File): Promise<ParsedFile[]> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE}/upload/zip`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'ZIP upload failed');
  }

  const data = await response.json();
  return data.files;
}

export async function uploadContent(files: ParsedFile[]): Promise<ParsedFile[]> {
  const response = await fetch(`${API_BASE}/upload/content`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ files }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Content upload failed');
  }

  const data = await response.json();
  return data.files;
}

export async function analyzeFiles(files: ParsedFile[]): Promise<AgentAnalysis> {
  const response = await fetch(`${API_BASE}/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ files }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Analysis failed');
  }

  return response.json();
}

export async function analyzeFilesStream(
  files: ParsedFile[],
  onProgress: (data: any) => void
): Promise<AgentAnalysis> {
  const response = await fetch(`${API_BASE}/analyze/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ files }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Stream analysis failed');
  }

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let result: AgentAnalysis | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const text = decoder.decode(value);
    const lines = text.split('\n');

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          const parsed = JSON.parse(line.slice(6));
          onProgress(parsed);

          if (parsed.type === 'complete') {
            result = parsed.data;
          }
        } catch {}
      }
    }
  }

  if (!result) throw new Error('No analysis result received');
  return result;
}
