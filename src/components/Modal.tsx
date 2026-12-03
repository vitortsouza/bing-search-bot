import React, { useEffect, useState } from 'react';

const ModalContainer: React.FC = () => {
  const [open, setOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-orange-600 dark:text-orange-300 cursor-pointer hover:text-orange-500 dark:hover:text-orange-400 bg-transparent border-none p-0 text-base"
      >
        Instruction
      </button>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
          onClick={() => setOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#242424] text-black dark:text-white rounded-lg p-6 max-w-md w-full mx-4 border border-orange-300"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="modal-title" className="text-orange-600 dark:text-orange-400 text-lg font-bold mb-3">
              Info
            </h2>
            <ol className="list-decimal list-inside space-y-1 text-sm">
              <li>Enter the number of searches (Max: 50 in single search).</li>
              <li>
                Press Enter in the "Number of Searches:" field to start
                searches (when no search is running).
              </li>
              <li>
                Press Esc to stop searches if they are running;
                otherwise it closes this dialog.
              </li>
              <li>
                Press T (or use the theme toggle button) to switch
                between light and dark mode.
              </li>
              <li>
                The query will be randomly generated and searched at a
                random interval between the configured min and max delay.
              </li>
              <li>The searches will be opened in new tabs.</li>
              <li>You can stop searching while searching.</li>
              <li>You can close all the tabs at once.</li>
            </ol>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="bg-orange-300 text-[#242424] rounded-md px-4 py-1"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ModalContainer;
