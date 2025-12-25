
import React, { useState, useRef } from 'react';
import { AdDimension, ImageFile, CsvRow, GeneratedAd } from './types';
import { parseAdDataFile } from './utils/excelParser';
import { generateAdImage } from './services/geminiService';

const App: React.FC = () => {
  const [images, setImages] = useState<ImageFile[]>([]);
  const [csvData, setCsvData] = useState<CsvRow[]>([]);
  const [selectedDimensions, setSelectedDimensions] = useState<AdDimension[]>([AdDimension.SQUARE]);
  const [stylePrompt, setStylePrompt] = useState<string>('Premium minimalist tech, glassmorphism UI elements, bold sleek typography');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [results, setResults] = useState<GeneratedAd[]>([]);
  const [progress, setProgress] = useState<{ current: number; total: number }>({ current: 0, total: 0 });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const excelInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files)
        .filter((file: any) => file.type.startsWith('image/'))
        .map((file: File) => ({
          id: Math.random().toString(36).substr(2, 9),
          file,
          preview: URL.createObjectURL(file)
        }));
      setImages(prev => [...prev, ...newFiles]);
    }
  };

  const handleDataFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const rows = await parseAdDataFile(file);
      setCsvData(rows);
    }
    // Reset input value to allow re-uploading the same file if needed
    if (excelInputRef.current) excelInputRef.current.value = '';
  };

  const removeImage = (id: string) => {
    setImages(prev => {
      const removed = prev.find(img => img.id === id);
      if (removed) URL.revokeObjectURL(removed.preview);
      return prev.filter(img => img.id !== id);
    });
  };

  const clearAllImages = () => {
    images.forEach(img => URL.revokeObjectURL(img.preview));
    setImages([]);
  };

  const toggleDimension = (dim: AdDimension) => {
    setSelectedDimensions(prev => 
      prev.includes(dim) ? prev.filter(d => d !== dim) : [...prev, dim]
    );
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  const startGeneration = async () => {
    if (images.length === 0 || csvData.length === 0) {
      alert("Please upload images and a localization file (XLSX/CSV).");
      return;
    }
    if (selectedDimensions.length === 0) {
      alert("Please select at least one ad dimension.");
      return;
    }

    setIsProcessing(true);
    const total = images.length * csvData.length * selectedDimensions.length;
    setProgress({ current: 0, total });
    
    try {
      for (const img of images) {
        const base64 = await fileToBase64(img.file);
        
        for (const row of csvData) {
          for (const dim of selectedDimensions) {
            try {
              const adUrl = await generateAdImage({
                image: base64,
                country: row.country,
                copy: row.copy,
                stylePrompt,
                dimension: dim
              });

              if (adUrl) {
                const newAd: GeneratedAd = {
                  id: Math.random().toString(36).substr(2, 9),
                  imageUrl: adUrl,
                  country: row.country,
                  dimension: dim,
                  originalImageId: img.id,
                  styleUsed: stylePrompt
                };
                setResults(prev => [newAd, ...prev]);
              }
            } catch (err) {
              console.error(`Failed generation for ${row.country} at ${dim}`, err);
            }
            setProgress(prev => ({ ...prev, current: prev.current + 1 }));
          }
        }
      }
    } finally {
      setIsProcessing(false);
      setProgress({ current: 0, total: 0 });
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f9fc] text-slate-900 pb-20">
      <header className="bg-white border-b sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-100">
              <i className="fas fa-layer-group text-xl"></i>
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-slate-900 uppercase">AdGenius Pro</h1>
              <p className="text-[10px] text-indigo-500 font-bold tracking-widest uppercase">Batch Campaign Factory</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
             {isProcessing && (
               <div className="flex items-center space-x-3 bg-indigo-50 px-5 py-2.5 rounded-2xl border border-indigo-100 shadow-sm">
                  <div className="w-2 h-2 bg-indigo-600 rounded-full animate-ping"></div>
                  <span className="text-sm font-bold text-indigo-700 whitespace-nowrap">
                    {progress.current} / {progress.total} Generated
                  </span>
               </div>
             )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Controls Sidebar */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* 1. Images Section */}
            <section className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] flex items-center">
                  <i className="fas fa-images mr-2 text-indigo-500"></i> Scene Images
                </h2>
                {images.length > 0 && (
                  <button onClick={clearAllImages} className="text-[10px] font-bold text-red-500 hover:underline">Clear Folder</button>
                )}
              </div>
              
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="group relative border-2 border-dashed border-slate-200 rounded-3xl p-6 flex flex-col items-center justify-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/50 transition-all active:scale-[0.98]"
              >
                {/* @ts-ignore */}
                <input type="file" ref={fileInputRef} webkitdirectory="true" directory="true" multiple className="hidden" onChange={handleImageUpload} />
                <i className="fas fa-cloud-upload-alt text-slate-300 text-3xl mb-2 group-hover:text-indigo-400"></i>
                <p className="text-sm font-bold text-slate-700">Drop Images Folder</p>
                <p className="text-[10px] text-slate-400 mt-1">{images.length} files in queue</p>
              </div>

              {images.length > 0 && (
                <div className="grid grid-cols-4 gap-2 max-h-40 overflow-y-auto p-1 scrollbar-hide">
                  {images.map(img => (
                    <div key={img.id} className="relative aspect-square rounded-xl border border-slate-100 overflow-hidden group/img shadow-sm">
                      <img src={img.preview} className="w-full h-full object-cover" alt="" />
                      <button 
                        onClick={(e) => { e.stopPropagation(); removeImage(img.id); }} 
                        className="absolute inset-0 bg-red-500/80 text-white opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center"
                      >
                        <i className="fas fa-times"></i>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 2. Localization Section */}
            <section className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] flex items-center">
                  <i className="fas fa-globe-americas mr-2 text-indigo-500"></i> Localization
                </h2>
                {csvData.length > 0 && (
                  <button onClick={() => setCsvData([])} className="text-[10px] font-bold text-red-500 hover:underline">Remove Data</button>
                )}
              </div>
              
              <div 
                onClick={() => excelInputRef.current?.click()}
                className={`group border-2 border-dashed rounded-3xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all active:scale-[0.98] ${csvData.length > 0 ? 'border-emerald-200 bg-emerald-50/50' : 'border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/50'}`}
              >
                <input type="file" ref={excelInputRef} accept=".xlsx, .xls, .csv" className="hidden" onChange={handleDataFileUpload} />
                <i className={`fas fa-file-excel text-3xl mb-2 ${csvData.length > 0 ? 'text-emerald-500' : 'text-slate-300 group-hover:text-indigo-400'}`}></i>
                <p className="text-sm font-bold text-slate-700 text-center">Localized Copy (XLSX/CSV)</p>
                <p className="text-[10px] text-slate-400 mt-1">{csvData.length} countries loaded</p>
              </div>

              {csvData.length > 0 && (
                <div className="max-h-32 overflow-y-auto space-y-2 pr-2">
                  {csvData.slice(0, 3).map((row, i) => (
                    <div key={i} className="flex justify-between p-2 rounded-xl bg-slate-50 border border-slate-100 text-[10px] font-medium">
                      <span className="text-indigo-600 font-bold uppercase">{row.country}</span>
                      <span className="text-slate-500 truncate ml-2 text-right flex-1">{row.copy}</span>
                    </div>
                  ))}
                  {csvData.length > 3 && <p className="text-[9px] text-center text-slate-400 font-bold tracking-widest">+ {csvData.length - 3} MORE MARKETS</p>}
                </div>
              )}
            </section>

            {/* 3. Settings Section */}
            <section className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 space-y-6">
              <h2 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] flex items-center">
                <i className="fas fa-sliders-h mr-2 text-indigo-500"></i> Ad Settings
              </h2>

              <div className="space-y-5">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 mb-3 uppercase tracking-widest">Select Sizes (Multi-select)</label>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.values(AdDimension).map(dim => (
                      <button 
                        key={dim}
                        onClick={() => toggleDimension(dim)}
                        className={`py-3 px-4 text-[10px] font-black rounded-2xl border transition-all flex items-center justify-center space-x-2 ${selectedDimensions.includes(dim) ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' : 'bg-white border-slate-100 text-slate-500 hover:border-indigo-200'}`}
                      >
                        {selectedDimensions.includes(dim) && <i className="fas fa-check-circle text-[12px]"></i>}
                        <span>{dim}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-500 mb-3 uppercase tracking-widest">Visual Style & Frame Type</label>
                  <textarea 
                    value={stylePrompt}
                    onChange={(e) => setStylePrompt(e.target.value)}
                    className="w-full text-sm font-medium rounded-2xl border-slate-100 focus:ring-indigo-500 focus:border-indigo-500 bg-slate-50/50 p-5 transition-all min-h-[100px]"
                    placeholder="e.g. Cinematic lighting, luxury gold borders, elegant serif fonts..."
                  />
                  <div className="mt-3 p-3 bg-indigo-50/50 rounded-2xl border border-indigo-100 flex items-start space-x-2">
                    <i className="fas fa-shield-alt text-indigo-400 mt-1 text-xs"></i>
                    <p className="text-[9px] text-indigo-700 leading-relaxed font-bold uppercase tracking-tight">
                      Locked: Original Scene Integrity <br/>
                      Adaptive: Framing, Fonts, and Layout
                    </p>
                  </div>
                </div>
              </div>

              <button 
                onClick={startGeneration}
                disabled={isProcessing || images.length === 0 || csvData.length === 0 || selectedDimensions.length === 0}
                className={`w-full py-5 rounded-2xl font-black text-[12px] uppercase tracking-widest text-white shadow-2xl transition-all flex items-center justify-center space-x-3 group ${
                  isProcessing || images.length === 0 || csvData.length === 0 || selectedDimensions.length === 0
                  ? 'bg-slate-200 cursor-not-allowed shadow-none'
                  : 'bg-indigo-600 hover:bg-indigo-700 hover:scale-[1.02] active:scale-[0.98] shadow-indigo-200'
                }`}
              >
                {isProcessing ? (
                  <i className="fas fa-sync fa-spin text-lg"></i>
                ) : (
                  <>
                    <span>Generate Bulk Ads</span>
                    <i className="fas fa-magic group-hover:rotate-12 transition-transform"></i>
                  </>
                )}
              </button>
            </section>
          </div>

          {/* Results Gallery */}
          <div className="lg:col-span-8">
            <div className="flex justify-between items-center mb-6">
               <h2 className="text-2xl font-black text-slate-800 tracking-tight">Campaign Output</h2>
               {results.length > 0 && (
                 <button onClick={() => setResults([])} className="text-[10px] font-black text-red-400 hover:text-red-500 uppercase tracking-widest transition-colors">
                   Reset Assets
                 </button>
               )}
            </div>

            {results.length === 0 && !isProcessing ? (
              <div className="bg-white rounded-[3rem] border-2 border-dashed border-slate-100 h-[650px] flex flex-col items-center justify-center text-slate-300 px-12 text-center shadow-sm">
                <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mb-8 border border-slate-50 shadow-inner">
                  <i className="fas fa-images text-3xl"></i>
                </div>
                <h3 className="text-lg font-black text-slate-600 mb-2 uppercase tracking-wide">Empty Gallery</h3>
                <p className="text-sm font-medium leading-relaxed max-w-sm text-slate-400">
                  Select your product images folder and campaign XLSX. <br/> 
                  One click generates ads for every market in every size.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {results.map(ad => (
                  <div key={ad.id} className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-500 group animate-in fade-in slide-in-from-bottom-4">
                    <div className="relative overflow-hidden bg-slate-50 aspect-square">
                       <img src={ad.imageUrl} alt="" className="w-full h-full object-contain" />
                       <div className="absolute top-5 left-5 right-5 flex justify-between items-start">
                          <div className="flex flex-col space-y-2">
                            <span className="px-4 py-1.5 bg-white/95 backdrop-blur shadow-sm rounded-full text-[10px] font-black uppercase tracking-[0.1em] text-indigo-600 border border-indigo-50 inline-block w-fit">
                              {ad.country}
                            </span>
                            <span className="px-3 py-1 bg-slate-900/90 backdrop-blur rounded-lg text-[10px] font-bold text-white tracking-widest inline-block w-fit">
                              {ad.dimension}
                            </span>
                          </div>
                       </div>
                    </div>
                    <div className="p-6 flex justify-between items-center bg-white border-t border-slate-50">
                       <div className="space-y-1">
                          <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Localized Asset</p>
                          <p className="text-xs font-bold text-slate-600 truncate max-w-[180px]">{ad.styleUsed}</p>
                       </div>
                       <a 
                        href={ad.imageUrl} 
                        download={`ad_${ad.country}_${ad.dimension}.png`}
                        className="w-14 h-14 bg-indigo-50 hover:bg-indigo-600 text-indigo-400 hover:text-white rounded-[1.25rem] flex items-center justify-center transition-all shadow-indigo-100 shadow-lg"
                       >
                         <i className="fas fa-download text-xl"></i>
                       </a>
                    </div>
                  </div>
                ))}

                {isProcessing && (
                  <div className="bg-white rounded-[2.5rem] border border-slate-50 p-2 shadow-sm">
                    <div className="aspect-square bg-slate-50 animate-pulse rounded-[2rem] flex flex-col items-center justify-center space-y-4">
                       <div className="w-12 h-12 rounded-full border-[6px] border-indigo-50 border-t-indigo-500 animate-spin"></div>
                       <p className="text-[10px] font-black text-indigo-300 uppercase tracking-widest text-center px-6">
                         Crunching pixels for <br/> global campaign...
                       </p>
                    </div>
                    <div className="h-20"></div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
