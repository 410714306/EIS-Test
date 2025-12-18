import React from 'react';

interface FileUploadProps {
  onDataLoaded: (content: string) => void;
}

const FileUpload: React.FC<FileUploadProps> = ({ onDataLoaded }) => {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      onDataLoaded(text);
    };
    reader.readAsText(file);
  };

  return (
    <div className="p-6 border-2 border-dashed border-science-500/30 rounded-lg bg-science-50 text-center hover:bg-science-100 transition-colors">
      <div className="flex flex-col items-center justify-center space-y-3">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-science-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
        <p className="text-sm text-science-800 font-medium">Upload EIS Data (CSV)</p>
        <input 
          type="file" 
          accept=".csv,.txt"
          onChange={handleFileChange}
          className="block w-full text-sm text-slate-500
            file:mr-4 file:py-2 file:px-4
            file:rounded-full file:border-0
            file:text-sm file:font-semibold
            file:bg-science-600 file:text-white
            hover:file:bg-science-800
            cursor-pointer"
        />
        <p className="text-xs text-slate-400">Supported format: Gamry/standard CSV with Frequency, Z', -Z'' columns</p>
      </div>
    </div>
  );
};

export default FileUpload;