import { useCallback, useState } from 'react';
import { Upload, FileArchive, FolderOpen, Loader2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { uploadFiles, uploadZip, analyzeFilesStream } from '../services/api';
import type { ParsedFile } from '../types';

export default function FileUpload() {
  const { setFiles, setAnalysis, setStatus, setStatusMessage, status } = useAppStore();
  const [dragActive, setDragActive] = useState(false);

  const handleAnalysis = useCallback(async (parsedFiles: ParsedFile[]) => {
    setFiles(parsedFiles);
    setStatus('analyzing');
    setStatusMessage('Analyzing agent files...');

    try {
      const analysis = await analyzeFilesStream(parsedFiles, (progress) => {
        if (progress.type === 'progress') {
          setStatusMessage(
            `Analyzing ${progress.data.agent} (${progress.data.current}/${progress.data.total})...`
          );
        }
      });
      setAnalysis(analysis);
      setStatus('complete');
    } catch (error: any) {
      setStatus('error');
      setStatusMessage(error.message || 'Analysis failed');
    }
  }, [setFiles, setAnalysis, setStatus, setStatusMessage]);

  const handleFileUpload = useCallback(async (fileList: FileList) => {
    setStatus('uploading');
    setStatusMessage('Uploading files...');

    try {
      const files = Array.from(fileList);
      
      // Check if it's a ZIP file
      if (files.length === 1 && files[0].name.endsWith('.zip')) {
        const parsed = await uploadZip(files[0]);
        await handleAnalysis(parsed);
        return;
      }

      const parsed = await uploadFiles(files);
      await handleAnalysis(parsed);
    } catch (error: any) {
      setStatus('error');
      setStatusMessage(error.message || 'Upload failed');
    }
  }, [handleAnalysis, setStatus, setStatusMessage]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);

    if (e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files);
    }
  }, [handleFileUpload]);

  const handleFolderSelect = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.webkitdirectory = true;
    input.multiple = true;
    input.onchange = (e) => {
      const target = e.target as HTMLInputElement;
      if (target.files && target.files.length > 0) {
        handleFileUpload(target.files);
      }
    };
    input.click();
  }, [handleFileUpload]);

  const handleFileSelect = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = '.md,.yaml,.yml,.json,.txt,.zip';
    input.onchange = (e) => {
      const target = e.target as HTMLInputElement;
      if (target.files && target.files.length > 0) {
        handleFileUpload(target.files);
      }
    };
    input.click();
  }, [handleFileUpload]);

  const isLoading = status === 'uploading' || status === 'analyzing';

  return (
    <div className="max-w-2xl mx-auto">
      {/* Drop zone */}
      <div
        className={`border-2 border-dashed rounded-xl p-12 text-center transition-all ${
          dragActive
            ? 'border-primary-500 bg-primary-50'
            : 'border-slate-300 hover:border-primary-400 hover:bg-slate-50'
        } ${isLoading ? 'pointer-events-none opacity-60' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
      >
        {isLoading ? (
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-10 h-10 text-primary-600 animate-spin" />
            <p className="text-sm text-slate-600">{useAppStore.getState().statusMessage}</p>
          </div>
        ) : (
          <>
            <Upload className="w-10 h-10 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-800 mb-2">
              Drop your agent files here
            </h3>
            <p className="text-sm text-slate-500 mb-6">
              Upload .github folders, ZIP files, or individual agent configuration files
            </p>

            <div className="flex items-center justify-center gap-3">
              <button
                onClick={handleFolderSelect}
                className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
              >
                <FolderOpen className="w-4 h-4" />
                Select Folder
              </button>
              <button
                onClick={handleFileSelect}
                className="flex items-center gap-2 px-4 py-2.5 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors"
              >
                <FileArchive className="w-4 h-4" />
                Upload Files/ZIP
              </button>
            </div>

            <p className="text-xs text-slate-400 mt-4">
              Supported: .md, .yaml, .yml, .json, .txt, .zip
            </p>
          </>
        )}
      </div>
    </div>
  );
}
