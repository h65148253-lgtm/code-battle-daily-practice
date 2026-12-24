import React from 'react';
import { Difficulty, ProgrammingLanguage } from '../../types';
import { getLanguageMeta } from '../../data/languages';

export const DifficultyBadge: React.FC<{ difficulty: Difficulty; className?: string }> = ({
  difficulty,
  className = '',
}) => {
  const styles: Record<Difficulty, string> = {
    Easy: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
    Medium: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30',
    Hard: 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border tracking-wide uppercase ${
        styles[difficulty] || styles.Easy
      } ${className}`}
    >
      {difficulty}
    </span>
  );
};

export const CategoryBadge: React.FC<{ category: 'Beginner' | 'Intermediate' | 'Advanced' }> = ({
  category,
}) => {
  const styles = {
    Beginner: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
    Intermediate: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30',
    Advanced: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold border ${styles[category]}`}
    >
      {category}
    </span>
  );
};

export const TargetBadge: React.FC<{ assignedTo: 'me' | 'friend' | 'both' }> = ({ assignedTo }) => {
  if (assignedTo === 'me') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
        For Me
      </span>
    );
  }
  if (assignedTo === 'friend') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/30">
        For Friend
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/30">
      For Both
    </span>
  );
};

export const LanguageBadge: React.FC<{
  language?: ProgrammingLanguage | string;
  showExtension?: boolean;
  className?: string;
}> = ({ language, showExtension = false, className = '' }) => {
  const meta = getLanguageMeta(language);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold border tracking-wide ${meta.badgeClass} ${className}`}
      title={`${meta.name} (${meta.runtimeLabel})`}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: meta.dotColor }}
      />
      <span>{meta.name}</span>
      {showExtension && <span className="opacity-70 font-mono">.{meta.extension}</span>}
    </span>
  );
};
