import React from 'react';
import { useTranslation } from 'react-i18next';
import { Languages, Check } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

export interface LanguageOption {
  code: string;
  label: string;
  flag: string;
}

export const supportedLanguages: LanguageOption[] = [
  { code: 'pt', label: 'Português', flag: '🇧🇷' },
  { code: 'en', label: 'English', flag: '🇺🇸' },
  { code: 'es', label: 'Español', flag: '🇪🇸' },
];

interface LanguageSelectorProps {
  className?: string;
  compact?: boolean;
}

export function LanguageSelector({ className, compact = false }: LanguageSelectorProps) {
  const { i18n, t } = useTranslation();
  const currentLang = i18n.language?.substring(0, 2) || 'pt';

  const handleLanguageChange = (code: string) => {
    i18n.changeLanguage(code);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = code === 'pt' ? 'pt-BR' : code;
    }
  };

  const activeOption = supportedLanguages.find((l) => l.code === currentLang) || supportedLanguages[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t('common.language', 'Idioma')}
          className={cn(
            'flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground',
            'hover:bg-muted/60 hover:text-foreground transition-colors duration-150 outline-none',
            'focus-visible:ring-1 focus-visible:ring-ring select-none',
            className
          )}
        >
          <Languages className="h-3.5 w-3.5 shrink-0 opacity-70" />
          <span className="uppercase tracking-wider font-semibold">
            {activeOption.code}
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40 animate-in-up" sideOffset={6}>
        {supportedLanguages.map((lang) => {
          const isSelected = currentLang === lang.code;
          return (
            <DropdownMenuItem
              key={lang.code}
              onClick={() => handleLanguageChange(lang.code)}
              className={cn(
                'flex items-center justify-between gap-2 text-xs cursor-pointer py-2',
                isSelected && 'bg-muted/50 font-medium text-foreground'
              )}
            >
              <span className="flex items-center gap-2">
                <span className="text-sm leading-none" role="img" aria-label={lang.label}>
                  {lang.flag}
                </span>
                <span>{lang.label}</span>
              </span>
              {isSelected && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
