"use client";

import { useState } from "react";
import { UploadCloud, FileText, Settings, Loader2, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function RubyFlowHome() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      if (e.dataTransfer.files[0].name.endsWith(".docx")) {
        setFile(e.dataTransfer.files[0]);
      } else {
        alert("Wordファイル (.docx) を指定してください。");
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const handleClearFile = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setFile(null);
  };

  const handleProcess = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/process", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Processing failed");

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ruby_${file.name}`;
      a.click();
    } catch (e) {
      console.error(e);
      alert("処理に失敗しました。Wordファイルが破損していないか確認してください。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-slate-50 dark:bg-slate-950 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-100 via-white to-white dark:from-blue-950 dark:via-slate-950 dark:to-slate-950 font-sans">
      
      {/* Main Content Area */}
      <main className="flex-1 flex flex-col items-center justify-center p-8 relative">
        <div className="absolute top-8 left-8">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            RubyFlow <span className="text-blue-500">.</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Smart Furigana Generator</p>
        </div>

        {/* Drag & Drop Zone (Glassmorphism) */}
        <div className="w-full max-w-2xl mt-16 md:mt-0">
          <Card className="bg-white/40 dark:bg-slate-900/40 backdrop-blur-2xl border-white/60 dark:border-slate-800/60 shadow-xl rounded-3xl overflow-hidden transition-all duration-300 hover:shadow-2xl hover:bg-white/50 dark:hover:bg-slate-900/50">
            <label 
              className="flex flex-col items-center justify-center p-20 border-2 border-dashed border-blue-200 dark:border-blue-900/50 m-4 rounded-2xl cursor-pointer group hover:border-blue-400 dark:hover:border-blue-700 transition duration-300 relative"
              onDragOver={handleDragOver}
              onDrop={handleDrop}
            >
              <input type="file" accept=".docx" className="hidden" onChange={handleFileChange} />
              <div className="h-24 w-24 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center mb-6 text-blue-500 dark:text-blue-400 group-hover:scale-110 transition-transform duration-300">
                <UploadCloud size={48} strokeWidth={1.5} />
              </div>
              <h3 className="text-2xl font-semibold text-slate-800 dark:text-slate-200 mb-2">
                Drop your Word file here
              </h3>
              <p className="text-slate-500 dark:text-slate-400 text-center max-w-sm mb-8">
                あるいはクリックしてローカルファイルを選択 (.docx)
              </p>

              {file && (
                <div onClick={(e) => e.preventDefault()} className="mt-4 flex items-center justify-between p-4 bg-white/80 dark:bg-slate-800/80 rounded-xl border border-blue-200 dark:border-slate-600 shadow-sm w-full max-w-sm cursor-default relative z-10">
                  <div className="flex items-center gap-3 overflow-hidden pr-2">
                    <FileText className="text-blue-500 flex-shrink-0" />
                    <span className="font-medium text-slate-700 dark:text-slate-300 truncate">{file.name}</span>
                  </div>
                  <button 
                    onClick={handleClearFile} 
                    className="p-1.5 rounded-full hover:bg-red-100/80 dark:hover:bg-red-900/30 text-slate-400 hover:text-red-500 transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>
              )}
            </label>
          </Card>
        </div>
      </main>

      {/* Settings Panel (Sidebar) */}
      <aside className="w-full md:w-[380px] p-6 border-l border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/70 backdrop-blur-xl flex flex-col">
        <div className="flex items-center gap-2 mb-8">
          <Settings className="text-slate-600 dark:text-slate-400" size={20} />
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">設定</h2>
        </div>

        <ScrollArea className="flex-1 pr-4">
          <div className="space-y-8">
            {/* Target Settings */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">フリガナ対象</h3>
              
              <div className="flex items-center justify-between p-4 bg-slate-100/50 dark:bg-slate-900/50 rounded-xl border border-transparent">
                <div className="space-y-0.5">
                  <Label htmlFor="english-ruby" className="text-base text-slate-400">英語ルビ（未実装）</Label>
                  <p className="text-xs text-slate-500">英単語の上にカタカナ読みを付与</p>
                </div>
                <Switch 
                  id="english-ruby" 
                  disabled
                  checked={false} 
                />
              </div>
            </div>

            {/* Font Settings */}
            <div className="space-y-6">
              <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">ルビのスタイル</h3>
              
              <div className="p-4 bg-blue-50/50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-800/50">
                <h4 className="font-medium text-blue-900 dark:text-blue-200 mb-2 flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-blue-500"></div>
                  Word 標準設定 (自動)
                </h4>
                <p className="text-sm text-blue-800 dark:text-blue-300 leading-relaxed">
                  ルビのフォントやサイズは、元の文章の文字書式を自動的に継承し、標準的なサイズ（約50%）でWordが自動生成します。
                </p>
              </div>
            </div>
            
            {/* Action Area */}
            <div className="pt-8">
              <Button 
                onClick={handleProcess}
                disabled={!file || loading}
                className="w-full h-14 rounded-xl font-bold text-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-xl shadow-blue-500/25 border-0 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:hover:scale-100 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" />
                    処理中...
                  </>
                ) : (
                  "フリガナを付与して保存"
                )}
              </Button>
            </div>
            
          </div>
        </ScrollArea>
      </aside>

    </div>
  );
}
