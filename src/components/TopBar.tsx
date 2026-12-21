import React from 'react';
import { Download } from 'lucide-react';
import { WorkspaceTab } from '../types/studio';
import { InstallAppButton } from './InstallAppButton';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onOpenExport: () => void;
  isRecording: boolean;
}

const NAV_TABS: { id: WorkspaceTab; label: string }[] = [
  { id: 'editor', label: 'Studio' },
  { id: 'scoreboard', label: 'Scoreboard' },
  { id: 'graphics', label: 'Graphics & Color' },
  { id: 'audio', label: 'Audio & Highlights' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onOpenExport,
  isRecording,
}) => {
  return (
    <header className="h-14 shrink-0 border-b border-white/10 bg-[#0E131D] px-4 sm:px-5 flex items-center justify-between gap-4 sm:gap-8">
      {/* Zone 1: Single-element Wordmark */}
      <a
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          onSelectTab('editor');
        }}
        className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
      >
        CreaseCut Studio
      </a>

      {/* Zone 2: Clean single-line navigation links */}
      <nav className="hidden md:flex items-center gap-6" aria-label="Studio Sections">
        {NAV_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive ? 'text-amber-400' : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {tab.label}
              {isActive && (
                <span className="absolute inset-x-0 -bottom-[15px] h-[2px] bg-amber-400" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Install App & Primary Export Action */}
      <div className="flex items-center gap-2 shrink-0">
        <InstallAppButton />
        <button
          type="button"
          onClick={onOpenExport}
          className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">{isRecording ? 'Recording Live' : 'Export Video'}</span>
          <span className="sm:hidden">{isRecording ? 'Rec' : 'Export'}</span>
        </button>
      </div>
    </header>
  );
};
