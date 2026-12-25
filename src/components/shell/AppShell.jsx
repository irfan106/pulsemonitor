import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ALERT_STORAGE_KEYS } from '../../constants/alerts';
import { PAGES } from '../../constants/scope';
import { useToast } from '../../hooks/toastContext';
import { useScope } from '../../hooks/useScope';
import { useStoredState } from '../../hooks/useStoredState';
import CommandPalette from './CommandPalette';
import Sidebar from './Sidebar';
import SignedOut from './SignedOut';

const NO_INCIDENTS = [];

const AppShell = ({ children }) => {
  const location = useLocation();
  const toast = useToast();
  const { workspace, project, isSignedIn } = useScope();
  const [incidents] = useStoredState(ALERT_STORAGE_KEYS.incidents, NO_INCIDENTS);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);

  const openIncidents = incidents.filter(
    (item) => item.workspace === workspace && item.project === project && item.status === 'open'
  ).length;

  const pageLabel = PAGES.find(({ path }) => path === location.pathname)?.label;
  useEffect(() => {
    const count = openIncidents ? `(${openIncidents}) ` : '';
    document.title = pageLabel ? `${count}${pageLabel} | PulseMonitor` : 'PulseMonitor';
  }, [openIncidents, pageLabel]);

  useEffect(() => {
    if (!isSignedIn) return undefined;
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        // Another dialog (such as the rule editor) keeps the keyboard until it closes.
        if (!document.querySelector('dialog[open]')) setIsPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSignedIn]);

  const closePalette = useCallback(() => setIsPaletteOpen(false), []);
  const copyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast('Link copied');
    } catch (error) {
      toast('The browser blocked copying. Copy the address bar instead.');
    }
  }, [toast]);

  if (!isSignedIn) return <SignedOut />;

  return (
    <div className="flex h-full flex-col md:flex-row">
      <Sidebar
        openIncidents={openIncidents}
        onOpenPalette={() => setIsPaletteOpen(true)}
        onCopyLink={copyLink}
      />
      <main className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</main>
      {isPaletteOpen ? <CommandPalette onClose={closePalette} onCopyLink={copyLink} /> : null}
    </div>
  );
};

export default AppShell;
