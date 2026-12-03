import { useCallback, useEffect, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import Input from './components/Input';
import Button from './components/Button';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import ModalContainer from './components/Modal';
import { SEARCH_QUERIES } from './data/queries';

type Theme = 'light' | 'dark';

const getInitialTheme = (): Theme => {
  const stored = window.localStorage.getItem('theme');
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
};

function App() {
  const [numSearches, setNumSearches] = useState<string>('25');
  const [queries, setQueries] = useState<string[]>(SEARCH_QUERIES);
  const [openedWindows, setOpenedWindows] = useState<Set<Window>>(
    new Set<Window>()
  );
  const searchedQueriesRef = useRef<Set<string>>(new Set<string>());
  const [sessionHistory, setSessionHistory] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [progress, setProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0,
  });
  const [countdown, setCountdown] = useState<number>(0);
  const [delayMin, setDelayMin] = useState<string>('5');
  const [delayMax, setDelayMax] = useState<string>('10');
  const [singleTabMode, setSingleTabMode] = useState<boolean>(true);
  const [importFileName, setImportFileName] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
    window.localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const isSearchingRef = useRef<boolean>(false);
  const singleTabWindowRef = useRef<Window | null>(null);

  const getDelayMs = (): number => {
    const min = Math.max(1, parseInt(delayMin, 10) || 5) * 1000;
    const max = Math.max(min, (parseInt(delayMax, 10) || 10) * 1000);
    return Math.floor(Math.random() * (max - min + 1)) + min;
  };

  const getDelayError = (
    minValue: string,
    maxValue: string
  ): string | null => {
    const min = parseInt(minValue, 10);
    const max = parseInt(maxValue, 10);
    if (Number.isNaN(min) || min < 1) {
      return 'Min delay must be at least 1.';
    }
    if (Number.isNaN(max)) {
      return 'Max delay must be a number.';
    }
    if (max < min) {
      return 'Max delay must be greater than or equal to min delay.';
    }
    return null;
  };

  const handleDelayMinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDelayMin(e.target.value);
  };

  const handleDelayMaxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDelayMax(e.target.value);
  };

  const handleDelayBlur = () => {
    const error = getDelayError(delayMin, delayMax);
    if (error) toast.error(error);
  };

  const countdownTimersRef = useRef<{
    interval?: ReturnType<typeof setInterval>;
    timeout?: ReturnType<typeof setTimeout>;
  }>({});
  const simulateResolveRef = useRef<(() => void) | null>(null);

  const clearCountdownTimers = useCallback(() => {
    if (countdownTimersRef.current.interval) {
      clearInterval(countdownTimersRef.current.interval);
    }
    if (countdownTimersRef.current.timeout) {
      clearTimeout(countdownTimersRef.current.timeout);
    }
    countdownTimersRef.current = {};
    // Resolve the pending simulateSearch promise so scheduleSearches can finish.
    if (simulateResolveRef.current) {
      const resolve = simulateResolveRef.current;
      simulateResolveRef.current = null;
      setCountdown(0);
      resolve();
    }
  }, []);

  useEffect(() => {
    return () => {
      // On unmount, just clear timers without resolving (component is gone).
      if (countdownTimersRef.current.interval) {
        clearInterval(countdownTimersRef.current.interval);
      }
      if (countdownTimersRef.current.timeout) {
        clearTimeout(countdownTimersRef.current.timeout);
      }
      countdownTimersRef.current = {};
      simulateResolveRef.current = null;
    };
  }, []);

  const simulateSearch = (ms: number) => {
    setCountdown(Math.ceil(ms / 1000));
    return new Promise<void>((resolve) => {
      simulateResolveRef.current = resolve;
      const interval = setInterval(() => {
        setCountdown((prev) => Math.max(prev - 1, 0));
      }, 1000);
      const timeout = setTimeout(() => {
        clearInterval(interval);
        countdownTimersRef.current = {};
        setCountdown(0);
        simulateResolveRef.current = null;
        resolve();
      }, ms);
      countdownTimersRef.current = { interval, timeout };
    });
  };

  function getRandomSearchQuery(): string {
    const remaining = queries.filter(
      (query) => !searchedQueriesRef.current.has(query)
    );
    const pool = remaining.length > 0 ? remaining : queries;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  const scheduleSearches = async () => {
    const numSearchesInt = parseInt(numSearches, 10);
    if (isNaN(numSearchesInt) || numSearchesInt < 1 || numSearchesInt > 50) {
      toast.error('Number of searches must be between 1 and 50.');
      return;
    }
    const uniqueQueriesCount = new Set(queries).size;
    if (numSearchesInt > uniqueQueriesCount) {
      toast.error(
        'Number of searches cannot exceed the number of unique queries.'
      );
      return;
    }
    const delayError = getDelayError(delayMin, delayMax);
    if (delayError) {
      toast.error(delayError);
      return;
    }

    isSearchingRef.current = true;
    setIsSearching(true);
    setProgress({ done: 0, total: numSearchesInt });
    toast(`Bing searches have been initiated with ${numSearchesInt} searches.`);

    let stopped = false;
    for (let i = 0; i < numSearchesInt; i++) {
      if (!isSearchingRef.current) {
        stopped = true;
        break;
      }

      const searchQuery = getRandomSearchQuery();
      const searchUrl = `https://www.bing.com/search?pglt=2083&q=${encodeURIComponent(
        searchQuery
      )}&FORM=ANNTA1&PC=U531`;

      let tab: Window | null = null;
      if (singleTabMode) {
        if (singleTabWindowRef.current && !singleTabWindowRef.current.closed) {
          singleTabWindowRef.current.location.href = searchUrl;
          tab = singleTabWindowRef.current;
        } else {
          tab = window.open(searchUrl, 'bing-search-bot');
          singleTabWindowRef.current = tab;
        }
      } else {
        tab = window.open(searchUrl, '_blank');
      }

      if (!tab) {
        toast.error('Pop-up blocked. Please allow pop-ups for this site.');
        stopped = true;
        break;
      }

      setOpenedWindows((prev) => new Set(prev).add(tab));
      searchedQueriesRef.current.add(searchQuery);
      setSessionHistory((prev) => [...prev, searchQuery]);
      setProgress((prev) => ({ ...prev, done: prev.done + 1 }));

      const delay = getDelayMs();
      await simulateSearch(delay);
    }

    isSearchingRef.current = false;
    setIsSearching(false);
    setCountdown(0);

    if (!stopped) {
      toast.success('All searches have been completed.', { autoClose: false });
    }
  };

  const stopSearches = useCallback(() => {
    if (!isSearching) {
      toast('No searches are running.');
      return;
    }
    isSearchingRef.current = false;
    clearCountdownTimers();
    toast('Upcoming searches have been stopped.');
  }, [isSearching, clearCountdownTimers]);

  const closeAllTabsHandler = () => {
    if (openedWindows.size === 0) {
      toast('No tabs are open.');
      return;
    }
    openedWindows.forEach((tab) => {
      try {
        tab.close();
      } catch {
        // ignore
      }
    });
    singleTabWindowRef.current = null;
    setOpenedWindows(new Set<Window>());
    toast('All tabs are closed.');
  };

  const clearHistory = () => {
    setSessionHistory([]);
    searchedQueriesRef.current = new Set<string>();
    toast('Session history cleared.');
  };

  const handleImportQueries = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      let imported: string[] = [];
      try {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) {
          imported = parsed.map((q) => String(q).trim()).filter(Boolean);
        }
      } catch {
        imported = text
          .split(/\r?\n/)
          .map((q) => q.trim())
          .filter(Boolean);
      }
      if (imported.length === 0) {
        toast.error('No queries found in file.');
        return;
      }
      setQueries(imported);
      searchedQueriesRef.current = new Set<string>();
      toast(`Imported ${imported.length} queries.`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isTyping =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        !!target?.isContentEditable;
      if (isTyping) return;
      if (e.key === 't' || e.key === 'T') {
        toggleTheme();
      } else if (e.key === 'Escape') {
        if (isSearchingRef.current) {
          stopSearches();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleTheme, stopSearches]);

  return (
    <>
      <div className="font-sans flex flex-col items-center justify-center min-h-[calc(100vh-56px)] gap-4 py-6 bg-white dark:bg-[#121212] text-black dark:text-white">
        <ToastContainer />
        <h1 className="text-center text-4xl font-bold text-orange-600 dark:text-orange-300">
          Bing Search Bot
        </h1>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          className="bg-orange-300 text-[#242424] rounded-full w-9 h-9 flex items-center justify-center text-lg transition-colors cursor-pointer hover:bg-[#ff982a]"
        >
          {theme === 'dark' ? '☀' : '☾'}
        </button>

        <div className="flex flex-col gap-3 items-center">
          <Input
            label="Number of Searches:"
            type="number"
            id="numSearches"
            value={numSearches}
            min={1}
            max={50}
            onChange={(e) => setNumSearches(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !isSearchingRef.current) {
                scheduleSearches();
              }
            }}
          />

          <div className="flex flex-col md:flex-row gap-2 items-stretch md:items-end">
            <Input
              label="Min delay (s):"
              type="number"
              id="delayMin"
              value={delayMin}
              min={1}
              onChange={handleDelayMinChange}
              onBlur={handleDelayBlur}
            />
            <Input
              label="Max delay (s):"
              type="number"
              id="delayMax"
              value={delayMax}
              min={1}
              onChange={handleDelayMaxChange}
              onBlur={handleDelayBlur}
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-orange-700 dark:text-orange-200">
            <input
              type="checkbox"
              checked={singleTabMode}
              onChange={(e) => setSingleTabMode(e.target.checked)}
            />
            Single tab mode
          </label>


        </div>

        {isSearching && (
          <p className="text-sm text-orange-700 dark:text-orange-200">
            Progress: {progress.done}/{progress.total}
            {countdown > 0 && ` · next in ${countdown}s`}
          </p>
        )}

        <div className="flex justify-center gap-2 flex-row flex-wrap">
          <Button onClick={scheduleSearches} disabled={isSearching}>
            Start Searches
          </Button>
          <Button onClick={stopSearches} disabled={!isSearching}>
            Stop Searches
          </Button>
          <Button onClick={closeAllTabsHandler}>
            Close all Tabs
          </Button>
        </div>

        <div className="flex flex-col items-center gap-1">
          <span className="text-sm text-orange-700 dark:text-orange-200">
            Import queries (txt/json):
          </span>
          <input
            type="file"
            accept=".txt,.json"
            onChange={handleImportQueries}
            ref={fileInputRef}
            className="hidden"
          />
          <Button
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            Choose file
          </Button>
          {importFileName && (
            <span className="text-xs">{importFileName}</span>
          )}
        </div>

        {sessionHistory.length > 0 && (
          <div className="w-full max-w-md">
            <div className="flex justify-between items-center mb-1">
              <span className="text-sm text-orange-700 dark:text-orange-200">
                Session history ({sessionHistory.length})
              </span>
              <button
                type="button"
                onClick={clearHistory}
                className="text-xs text-orange-600 dark:text-orange-300 hover:text-orange-500 dark:hover:text-orange-400"
              >
                Clear
              </button>
            </div>
            <ul className="text-xs text-gray-600 dark:text-gray-300 max-h-40 overflow-auto border border-orange-300/30 rounded p-2">
              {sessionHistory.map((q, i) => (
                <li key={`${q}-${i}`}>{q}</li>
              ))}
            </ul>
          </div>
        )}

        <ModalContainer />
      </div>
      <footer className="text-center text-sm text-black dark:text-white flex flex-col justify-center items-center p-2">
        <span className="text-orange-700 dark:text-orange-300">
          Bing Search Bot
        </span>
      </footer>
      <Analytics />
    </>
  );
}

export default App;
