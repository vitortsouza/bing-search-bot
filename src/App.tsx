import { useEffect, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import Input from './components/Input';
import Button from './components/Button';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import ModalContainer from './components/Modal';
import { SEARCH_QUERIES } from './data/queries';

function App() {
  const [numSearches, setNumSearches] = useState<string>('25');
  const [data, setData] = useState<string[]>(SEARCH_QUERIES);
  const [openedWindows, setOpenedWindows] = useState<Set<Window>>(
    new Set<Window>()
  );
  const [searchedQueries, setSearchedQueries] = useState<Set<string>>(
    new Set<string>()
  );
  const [sessionHistory, setSessionHistory] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [progress, setProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0,
  });
  const [countdown, setCountdown] = useState<number>(0);
  const [delayMin, setDelayMin] = useState<string>('5');
  const [delayMax, setDelayMax] = useState<string>('10');
  const [singleTabMode, setSingleTabMode] = useState<boolean>(false);

  const isSearchingRef = useRef<boolean>(false);
  const singleTabWindowRef = useRef<Window | null>(null);

  useEffect(() => {
    setData(SEARCH_QUERIES);
  }, []);

  const getDelayMs = (): number => {
    const min = Math.max(1, parseInt(delayMin, 10) || 5) * 1000;
    const max = Math.max(min, (parseInt(delayMax, 10) || 10) * 1000);
    return Math.floor(Math.random() * (max - min + 1)) + min;
  };

  const simulateSearch = async (ms: number) => {
    const seconds = Math.ceil(ms / 1000);
    setCountdown(seconds);
    return new Promise<void>((resolve) => {
      let remaining = seconds;
      const interval = setInterval(() => {
        remaining -= 1;
        setCountdown(remaining > 0 ? remaining : 0);
        if (remaining <= 0) {
          clearInterval(interval);
        }
      }, 1000);
      setTimeout(() => {
        clearInterval(interval);
        setCountdown(0);
        resolve();
      }, ms);
    });
  };

  function getRandomSearchQuery(): string {
    const available = data.filter((query) => !searchedQueries.has(query));

    if (available.length === 0) {
      const randomIndex = Math.floor(Math.random() * data.length);
      return data[randomIndex];
    }

    const randomIndex = Math.floor(Math.random() * available.length);
    return available[randomIndex];
  }

  const scheduleSearches = async () => {
    if (!numSearches) {
      toast.info('Please enter the number of searches.');
      return;
    }
    if (!data || data.length === 0) {
      toast.error('No search queries found. Error in fetching data.');
      return;
    }

    const numSearchesInt = parseInt(numSearches, 10);
    if (isNaN(numSearchesInt) || numSearchesInt < 1 || numSearchesInt > 50) {
      toast.error('Number of searches must be between 1 and 50.');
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

      let newTab: Window | null = null;
      if (singleTabMode) {
        if (singleTabWindowRef.current && !singleTabWindowRef.current.closed) {
          singleTabWindowRef.current.location.href = searchUrl;
          newTab = singleTabWindowRef.current;
        } else {
          newTab = window.open(searchUrl, 'bing-search-bot');
          singleTabWindowRef.current = newTab;
        }
      } else {
        newTab = window.open(searchUrl, '_blank');
      }

      if (newTab) {
        if (!singleTabMode) {
          setOpenedWindows((prev) => new Set(prev).add(newTab as Window));
        }
        setSearchedQueries((prev) => new Set(prev).add(searchQuery));
        setSessionHistory((prev) => [...prev, searchQuery]);
        setProgress((prev) => ({ ...prev, done: prev.done + 1 }));
      } else {
        toast.error('Pop-up blocked. Please allow pop-ups for this site.');
        stopped = true;
        break;
      }

      const delay = getDelayMs();
      await simulateSearch(delay);
    }

    isSearchingRef.current = false;
    setIsSearching(false);
    setCountdown(0);

    if (stopped) {
      toast.info('Upcoming searches have been stopped.');
    } else {
      toast.success('All searches have been completed.', { autoClose: false });
    }
  };

  const handleNumSearchesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (value === '') {
      setNumSearches('');
    } else {
      const num = parseInt(value, 10);
      if (!isNaN(num) && num >= 1 && num <= 50) {
        setNumSearches(value);
      }
    }
  };

  const stopSearches = () => {
    if (!isSearching) {
      toast('No searches are running.');
      return;
    }
    isSearchingRef.current = false;
    toast('Upcoming searches have been stopped.');
  };

  const closeAllTabsHandler = () => {
    if (openedWindows.size < 1 && !singleTabWindowRef.current) {
      toast('No tabs are open.');
      return;
    }
    openedWindows.forEach((searchWindow) => {
      try {
        searchWindow.close();
      } catch {
        // ignore
      }
    });
    if (singleTabWindowRef.current) {
      try {
        singleTabWindowRef.current.close();
      } catch {
        // ignore
      }
      singleTabWindowRef.current = null;
    }
    setOpenedWindows(new Set<Window>());
    toast('All tabs are closed.');
  };

  const clearHistory = () => {
    setSessionHistory([]);
    setSearchedQueries(new Set<string>());
    toast('Session history cleared.');
  };

  const handleImportQueries = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '');
        let queries: string[] = [];
        try {
          const parsed = JSON.parse(text);
          if (Array.isArray(parsed)) {
            queries = parsed.map((q) => String(q).trim()).filter(Boolean);
          }
        } catch {
          queries = text
            .split(/\r?\n/)
            .map((q) => q.trim())
            .filter(Boolean);
        }
        if (queries.length > 0) {
          setData(queries);
          setSearchedQueries(new Set<string>());
          toast(`Imported ${queries.length} queries.`);
        } else {
          toast.error('No queries found in file.');
        }
      } catch {
        toast.error('Failed to import queries.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <>
      <div className="font-sans flex flex-col items-center justify-center min-h-[calc(100vh-56px)] gap-4 py-6">
        <ToastContainer />
        <h1 className="text-center text-4xl font-bold text-orange-300">
          Bing Search Bot
        </h1>

        <div className="flex flex-col gap-3 items-center">
          <Input
            label="Number of Searches:"
            type="number"
            id="numSearches"
            value={numSearches}
            min={1}
            max={50}
            onChange={handleNumSearchesChange}
          />

          <div className="flex gap-2 items-end">
            <Input
              label="Min delay (s):"
              type="number"
              id="delayMin"
              value={delayMin}
              min={1}
              onChange={(e) => setDelayMin(e.target.value)}
            />
            <Input
              label="Max delay (s):"
              type="number"
              id="delayMax"
              value={delayMax}
              min={1}
              onChange={(e) => setDelayMax(e.target.value)}
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-orange-200">
            <input
              type="checkbox"
              checked={singleTabMode}
              onChange={(e) => setSingleTabMode(e.target.checked)}
            />
            Single tab mode
          </label>

          <label className="text-sm text-orange-200 cursor-pointer">
            Import queries (txt/json):
            <input
              type="file"
              accept=".txt,.json"
              onChange={handleImportQueries}
              className="ml-2 text-xs"
            />
          </label>
        </div>

        {isSearching && (
          <p className="text-sm text-orange-200">
            Progress: {progress.done}/{progress.total}
            {countdown > 0 && ` · next in ${countdown}s`}
          </p>
        )}

        <div className="flex justify-between gap-2 flex-row">
          <Button onClick={scheduleSearches} disabled={isSearching}>
            Start Searches
          </Button>
          <Button onClick={stopSearches} disabled={!isSearching}>
            Stop Searches
          </Button>
        </div>
        <Button onClick={closeAllTabsHandler}>
          Close all Tabs
        </Button>

        {sessionHistory.length > 0 && (
          <div className="w-full max-w-md">
            <div className="flex justify-between items-center mb-1">
              <span className="text-sm text-orange-200">
                Session history ({sessionHistory.length})
              </span>
              <button
                type="button"
                onClick={clearHistory}
                className="text-xs text-orange-300 hover:text-orange-400"
              >
                Clear
              </button>
            </div>
            <ul className="text-xs text-gray-300 max-h-40 overflow-auto border border-orange-300/30 rounded p-2">
              {sessionHistory.map((q, i) => (
                <li key={`${q}-${i}`}>{q}</li>
              ))}
            </ul>
          </div>
        )}

        <ModalContainer />
      </div>
      <footer className="text-center text-sm text-white flex flex-col justify-center items-center p-2">
        <span>
          Made with ❤️ by{' '}
          <a
            className="text-orange-300 cursor-pointer hover:text-orange-400"
            href="https://github.com/Arzzam"
            target="_blank"
            rel="noopener noreferrer"
          >
            Arzzam
          </a>
        </span>
        <div className="flex items-center justify-center">
          <span className="text-orange-300">
            Give a ⭐ on GitHub if you liked it!
          </span>
          <a
            href="https://github.com/Arzzam/bing-search-bot"
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="ml-1 text-white hover:text-orange-300 w-4 h-4 cursor-pointer"
            >
              <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
              <path d="M9 18c-4.51 2-5-2-7-2" />
            </svg>
          </a>
        </div>
      </footer>
      <Analytics />
    </>
  );
}

export default App;
