'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export function ScienceNote({
  label = 'Why? (Scientific Cause)',
  title,
  explanation,
  formula,
  className = '',
}: {
  label?: string;
  title: string;
  explanation: string;
  formula?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className={`inline-block w-full ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-[11px] font-mono font-semibold transition-colors ${
          open
            ? 'border-teal bg-teal text-parchment'
            : 'border-teal/50 bg-tealSoft/60 text-teal hover:bg-tealSoft'
        }`}
      >
        <span>{open ? 'Hide explanation' : label}</span>
        <span aria-hidden="true">{open ? '▴' : '▾'}</span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-2 border-l-2 border-teal bg-[#FAF6EE] border-t border-r border-b border-rule px-4 py-3 text-xs leading-relaxed text-ink">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-teal font-bold mb-1">
                {title}
              </p>
              <p className="text-umber">{explanation}</p>
              {formula && (
                <p className="mt-2 font-mono text-[11px] text-ink bg-paper border border-rule px-2.5 py-1.5 overflow-x-auto">
                  {formula}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
