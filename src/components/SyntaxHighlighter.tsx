import { useEffect, useRef } from 'react';
import Prism from 'prismjs';
import 'prismjs/themes/prism.css';

// Import core languages first
import 'prismjs/components/prism-markup-templating';

// Import common languages
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-tsx';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-c';
import 'prismjs/components/prism-cpp';
import 'prismjs/components/prism-csharp';
import 'prismjs/components/prism-ruby';
import 'prismjs/components/prism-go';
import 'prismjs/components/prism-rust';
import 'prismjs/components/prism-swift';
import 'prismjs/components/prism-kotlin';
import 'prismjs/components/prism-scala';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-yaml';
import 'prismjs/components/prism-toml';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-scss';
import 'prismjs/components/prism-sass';
import 'prismjs/components/prism-markdown';
import 'prismjs/components/prism-docker';
import 'prismjs/components/prism-makefile';

interface SyntaxHighlighterProps {
  code: string;
  language: string;
  showLineNumbers?: boolean;
  className?: string;
}

export function SyntaxHighlighter({
  code,
  language,
  showLineNumbers = false,
  className = ''
}: SyntaxHighlighterProps) {
  const codeRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (codeRef.current) {
      try {
        Prism.highlightElement(codeRef.current);
      } catch (error) {
        console.warn('Syntax highlighting failed:', error);
        // Fallback to plain text if highlighting fails
      }
    }
  }, [code, language]);

  // Map some common language aliases
  const normalizeLanguage = (lang: string): string => {
    const languageMap: Record<string, string> = {
      'js': 'javascript',
      'ts': 'typescript',
      'py': 'python',
      'rb': 'ruby',
      'sh': 'bash',
      'yml': 'yaml',
      'dockerfile': 'docker',
      'makefile': 'makefile',
      'md': 'markdown'
    };

    return languageMap[lang] || lang;
  };

  const normalizedLanguage = normalizeLanguage(language);

  return (
    <div className={`relative ${className}`}>
      <pre className={`${showLineNumbers ? 'line-numbers' : ''} !bg-muted/30 !border-0 !rounded-lg !p-4 !text-sm !font-mono overflow-auto`}>
        <code
          ref={codeRef}
          className={`language-${normalizedLanguage}`}
        >
          {code}
        </code>
      </pre>
    </div>
  );
}