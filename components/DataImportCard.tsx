import React, { useRef } from 'react';

interface DataImportCardProps {
  onDataLoaded: (content: string) => void;
  pointCount: number;
  onExport: () => void;
}

const DataImportCard: React.FC<DataImportCardProps> = ({ onDataLoaded, pointCount, onExport }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      onDataLoaded(event.target?.result as string);
    };
    reader.readAsText(file);
    // Reset input so the same file can be selected again if needed
    e.target.value = '';
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200">
      <h3 className="text-lg font-bold text-slate-800 mb-4">Upload Data</h3>
      
      <div 
        onClick={() => fileInputRef.current?.click()}
        className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center cursor-pointer hover:bg-slate-50 transition-colors group"
      >
        <div className="text-slate-600 font-medium group-hover:text-science-600">Click to upload CSV</div>
        <div className="text-slate-400 text-xs mt-1">Columns: Freq, Z', -Z''</div>
        <input 
          type="file" 
          ref={fileInputRef}
          className="hidden" 
          accept=".csv,.txt"
          onChange={handleFileChange}
        />
      </div>

      <div className="text-center mt-3 text-sm font-medium text-green-600">
        {pointCount > 0 ? `${pointCount} points loaded` : 'No data loaded'}
      </div>

      <div className="mt-4 pt-4 border-t border-slate-100">
        <button 
          onClick={onExport}
          disabled={pointCount === 0}
          className={`w-full py-2 px-4 border rounded font-medium transition-colors
            ${pointCount === 0 
              ? 'border-slate-200 text-slate-300 cursor-not-allowed' 
              : 'border-slate-300 text-slate-600 hover:bg-slate-50 hover:text-slate-800'
            }
          `}
        >
          Export CSV
        </button>
      </div>
    </div>
  );
};

export default DataImportCard;