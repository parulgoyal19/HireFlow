import React from 'react';
import { Sparkles } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full border-t border-[#1A1A1A]/15 bg-[#D5C7BD] py-8 px-6 mt-auto">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-6 h-6 rounded-md bg-[#1A1A1A] text-white font-extrabold shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-extrabold text-sm text-[#1A1A1A]">
            HireFlow
          </span>
          <span className="text-[#1A1A1A]/40 text-xs font-bold">|</span>
          <p className="text-xs font-semibold text-[#1A1A1A]">
            Smart Resume Builder & ATS Optimizer
          </p>
        </div>
        <div className="flex gap-6 text-xs font-bold text-[#1A1A1A]">
          <a href="#" className="hover:underline transition-all">Privacy Policy</a>
          <a href="#" className="hover:underline transition-all">Terms of Service</a>
          <a href="#" className="hover:underline transition-all">Contact Support</a>
        </div>
        <p className="text-[11px] font-bold text-[#1A1A1A]">
          &copy; {new Date().getFullYear()} HireFlow Inc. All rights reserved.
        </p>
      </div>
    </footer>
  );
};
