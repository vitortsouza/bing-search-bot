import React, { useEffect, useRef, useState } from 'react';
import Button from './Button';

interface ModalContainerProps {
  onOpenChange?: (open: boolean) => void;
}

const ModalContainer: React.FC<ModalContainerProps> = ({ onOpenChange }) => {
  const [open, setOpen] = useState<boolean>(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) return;
    const trigger = triggerRef.current;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    dialogRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      trigger?.focus();
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        ref={triggerRef}
        onClick={() => setOpen(true)}
        className="text-orange-600 dark:text-orange-300 cursor-pointer hover:text-orange-500 dark:hover:text-orange-400 bg-transparent border-none p-0 text-base"
      >
        Instruction
      </button>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
          onClick={() => setOpen(false)}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            aria-describedby="modal-instructions"
            tabIndex={-1}
            className="bg-white dark:bg-[#242424] text-black dark:text-white rounded-lg p-6 max-w-md w-full mx-4 border border-orange-300 focus:outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="modal-title"
              className="text-orange-600 dark:text-orange-400 text-lg font-bold mb-3"
            >
              Info
            </h2>
            <ol
              id="modal-instructions"
              className="list-decimal list-inside space-y-1 text-sm"
            >
              <li>Enter the number of searches (Max: 50 in single search).</li>
              <li>
                Press Enter in the "Number of Searches:" field to start
                searches (when no search is running).
              </li>
              <li>
                Press Esc to stop searches if they are running (and to
                close this dialog).
              </li>
              <li>
                Press T (or use the theme toggle button) to switch
                between light and dark mode.
              </li>
              <li>
                The query will be randomly generated and searched at a
                random interval between the configured min and max delay.
              </li>
              <li>
                The searches open in new tabs, or in one reused tab when
                Single tab mode is on.
              </li>
              <li>You can stop searching while searching.</li>
              <li>You can close all the tabs at once.</li>
            </ol>
            <div className="mt-4 flex justify-end">
              <Button onClick={() => setOpen(false)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ModalContainer;
