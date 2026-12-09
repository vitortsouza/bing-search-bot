import { useCallback, useEffect, useRef, useState } from 'react';
import Input from './components/Input';
import Button from './components/Button';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import ModalContainer from './components/Modal';
import { SEARCH_QUERIES } from './data/queries';

type Theme = 'light' | 'dark';

const MAX_SEARCHES = 50;
const MAX_DELAY_SECONDS = 300;
const MAX_IMPORT_BYTES = 1_000_000;
const MAX_IMPORT_QUERIES = 500;

const getInitialTheme = (): Theme => {
  try {
    const stored = window.localStorage.getItem('theme');
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // localStorage can throw when storage is blocked.
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
};

const getNumSearchesError = (value: string): string | null => {
  const parsed = Number(value);
  if (value.trim() === '' || !Number.isInteger(parsed)) {
    return 'Enter a whole number.';
  }
  if (parsed < 1 || parsed > MAX_SEARCHES) {
    return `Number of searches must be between 1 and ${MAX_SEARCHES}.`;
  }
  return null;
};

const getDelayError = (minValue: string, maxValue: string): string | null => {
  const min = Number(minValue);
  const max = Number(maxValue);
  if (minValue.trim() === '' || !Number.isInteger(min)) {
    return 'Min delay must be a whole number.';
  }
  if (min < 1) {
    return 'Min delay must be at least 1.';
  }
  if (min > MAX_DELAY_SECONDS) {
    return `Min delay must be ${MAX_DELAY_SECONDS} or less.`;
  }
  if (maxValue.trim() === '' || !Number.isInteger(max)) {
    return 'Max delay must be a whole number.';
  }
  if (max > MAX_DELAY_SECONDS) {
    return `Max delay must be ${MAX_DELAY_SECONDS} or less.`;
  }
  if (max < min) {
    return 'Max delay must be greater than or equal to min delay.';
  }
  return null;
};

const parseQueryFile = (text: string): string[] => {
  let imported: string[] = [];
  try {
    const parsed: unknown = JSON.parse(text);
    if (Array.isArray(parsed)) {
      imported = parsed
        .filter((q) => typeof q === 'string' || typeof q === 'number')
        .map((q) => String(q).trim())
        .filter(Boolean);
    }
  } catch {
    imported = text
      .split(/\r?\n/)
      .map((q) => q.trim())
      .filter(Boolean);
  }
  return Array.from(new Set(imported)).slice(0, MAX_IMPORT_QUERIES);
};

function App() {
  const [numSearches, setNumSearches] = useState<string>('25');
  const [numSearchesError, setNumSearchesError] = useState<string | null>(null);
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
  const [delayError, setDelayError] = useState<string | null>(null);
  const [singleTabMode, setSingleTabMode] = useState<boolean>(true);
  const [importFileName, setImportFileName] = useState<string>('');
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
    try {
      window.localStorage.setItem('theme', theme);
    } catch {
      // Ignore storage errors (private mode, blocked storage).
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const isSearchingRef = useRef<boolean>(false);
  const runIdRef = useRef<number>(0);
  const singleTabWindowRef = useRef<Window | null>(null);

  const getDelayMs = (): number => {
    const minSeconds = Math.max(
      1,
      Math.min(MAX_DELAY_SECONDS, Number(delayMin) || 5)
    );
    const maxSeconds = Math.max(
      minSeconds,
      Math.min(MAX_DELAY_SECONDS, Number(delayMax) || 10)
    );
    const min = minSeconds * 1000;
    const max = maxSeconds * 1000;
    return Math.floor(Math.random() * (max - min + 1)) + min;
  };

  const handleDelayMinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDelayMin(e.target.value);
    setDelayError(null);
  };

  const handleDelayMaxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDelayMax(e.target.value);
    setDelayError(null);
  };

  const handleDelayBlur = () => {
    setDelayError(getDelayError(delayMin, delayMax));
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
      // On unmount, stop the run and release the pending promise so the loop ends.
      isSearchingRef.current = false;
      runIdRef.current += 1;
      if (countdownTimersRef.current.interval) {
        clearInterval(countdownTimersRef.current.interval);
      }
      if (countdownTimersRef.current.timeout) {
        clearTimeout(countdownTimersRef.current.timeout);
      }
      countdownTimersRef.current = {};
      const resolve = simulateResolveRef.current;
      simulateResolveRef.current = null;
      resolve?.();
    };
  }, []);

  const simulateSearch = (ms: number) => {
    setCountdown(Math.ceil(ms / 1000));
    return new Promise<void>((resolve) => {
      simulateResolveRef.current = resolve;
      const deadline = Date.now() + ms;
      const interval = setInterval(() => {
        setCountdown(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
      }, 250);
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

  const getUnusedQueries = (): string[] =>
    Array.from(new Set(queries)).filter(
      (query) => !searchedQueriesRef.current.has(query)
    );

  const scheduleSearches = async () => {
    if (isSearchingRef.current) return;

    const numError = getNumSearchesError(numSearches);
    if (numError) {
      setNumSearchesError(numError);
      toast.error(numError);
      return;
    }
    const numSearchesInt = Number(numSearches);

    const delayValidationError = getDelayError(delayMin, delayMax);
    if (delayValidationError) {
      setDelayError(delayValidationError);
      toast.error(delayValidationError);
      return;
    }

    const unusedQueriesCount = getUnusedQueries().length;
    if (numSearchesInt > unusedQueriesCount) {
      toast.error(
        `Number of searches cannot exceed the number of unused queries (${unusedQueriesCount}).`
      );
      return;
    }

    const runId = ++runIdRef.current;
    isSearchingRef.current = true;
    setIsSearching(true);
    setProgress({ done: 0, total: numSearchesInt });
    toast(
      `Bing searches have been initiated with ${numSearchesInt} searches.`
    );

    let stopped = false;
    for (let i = 0; i < numSearchesInt; i++) {
      if (runId !== runIdRef.current || !isSearchingRef.current) {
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

      // Do not wait after the last search: nothing runs after it.
      if (i < numSearchesInt - 1) {
        await simulateSearch(getDelayMs());
      }
    }

    // A newer run (or unmount) owns the state now.
    if (runId !== runIdRef.current) return;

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
    const openTabs = Array.from(openedWindows).filter((tab) => !tab.closed);
    if (openTabs.length === 0) {
      singleTabWindowRef.current = null;
      setOpenedWindows(new Set<Window>());
      toast('No tabs are open.');
      return;
    }
    openTabs.forEach((tab) => {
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
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      toast.error('File is too large. The limit is 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
      toast.error('Could not read the file. Please try again.');
    };
    reader.onload = () => {
      const imported = parseQueryFile(String(reader.result ?? ''));
      if (imported.length === 0) {
        toast.error('No queries found in file.');
        return;
      }
      setQueries(imported);
      setImportFileName(file.name);
      searchedQueriesRef.current = new Set<string>();
      toast(`Imported ${imported.length} queries.`);
    };
    reader.readAsText(file);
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
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 't' || e.key === 'T') {
        toggleTheme();
      } else if (e.key === 'Escape') {
        if (modalOpen) return; // The modal handles its own Escape.
        if (isSearchingRef.current) {
          stopSearches();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleTheme, stopSearches, modalOpen]);

  const uniqueQueryCount = new Set(queries).size;
  const unusedQueryCount = getUnusedQueries().length;

  return (
    <>
      <div className="font-sans flex flex-col items-center justify-center min-h-[calc(100vh-56px)] gap-4 py-6 bg-white dark:bg-[#121212] text-black dark:text-white">
        <ToastContainer theme={theme} />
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
            max={MAX_SEARCHES}
            error={numSearchesError ?? undefined}
            onChange={(e) => {
              const value = e.target.value;
              setNumSearches(value);
              setNumSearchesError(
                value.trim() === '' ? null : getNumSearchesError(value)
              );
            }}
            onBlur={() => setNumSearchesError(getNumSearchesError(numSearches))}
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
              max={MAX_DELAY_SECONDS}
              aria-invalid={delayError ? true : undefined}
              aria-describedby={delayError ? 'delay-error' : undefined}
              onChange={handleDelayMinChange}
              onBlur={handleDelayBlur}
            />
            <Input
              label="Max delay (s):"
              type="number"
              id="delayMax"
              value={delayMax}
              min={1}
              max={MAX_DELAY_SECONDS}
              aria-invalid={delayError ? true : undefined}
              aria-describedby={delayError ? 'delay-error' : undefined}
              onChange={handleDelayMaxChange}
              onBlur={handleDelayBlur}
            />
          </div>
          {delayError && (
            <p
              id="delay-error"
              role="alert"
              className="text-xs text-red-600 dark:text-red-400 max-w-64 text-center"
            >
              {delayError}
            </p>
          )}

          <label className="flex items-center gap-2 text-sm text-orange-700 dark:text-orange-200">
            <input
              type="checkbox"
              checked={singleTabMode}
              onChange={(e) => setSingleTabMode(e.target.checked)}
            />
            Single tab mode
          </label>

          <p className="text-xs text-orange-700 dark:text-orange-200">
            {unusedQueryCount} of {uniqueQueryCount} queries unused
          </p>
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
          <Button onClick={closeAllTabsHandler}>Close all Tabs</Button>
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
          <Button size="sm" onClick={() => fileInputRef.current?.click()}>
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
                className="text-xs text-orange-600 dark:text-orange-300 hover:text-orange-500 dark:hover:text-orange-400 cursor-pointer"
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

        <ModalContainer onOpenChange={setModalOpen} />
      </div>
      <footer className="text-center text-sm text-black dark:text-white flex flex-col justify-center items-center p-2">
        <span className="text-orange-700 dark:text-orange-300">
          Bing Search Bot
        </span>
      </footer>
    </>
  );
}

export default App;
