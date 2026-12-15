'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { AlignLeft } from 'lucide-react';
import Wordmark from '@/components/brand/Wordmark';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

export function WorkspaceBrand({ href, label, onClick }: { href: string; label: string; onClick?: () => void }) {
  return <Link href={href} onClick={onClick} className="ws-brand" aria-label={label}><Wordmark className="text-xl" /></Link>;
}

interface WorkspaceFrameProps {
  home: string;
  label: string;
  section: string;
  menuLabel: string;
  menuTitle: string;
  navigation: (dismiss?: () => void) => ReactNode;
  actions?: ReactNode;
  mobileLinks?: ReactNode;
  children: ReactNode;
}

export function WorkspaceFrame({ home, label, section, menuLabel, menuTitle, navigation, actions, mobileLinks, children }: WorkspaceFrameProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const close = () => { if (desktop.matches) setOpen(false); };
    desktop.addEventListener('change', close);
    return () => desktop.removeEventListener('change', close);
  }, []);

  return (
    <div className="ws-frame">
      <a href="#workspace-content" className="ws-skip">Skip to workspace content</a>
      <aside className="ws-rail ws-desktop-rail" aria-label={menuTitle}>
        <WorkspaceBrand href={home} label={label} />
        {navigation()}
      </aside>
      <div className="ws-body">
        <header className="ws-topbar">
          <div className="ws-topbar-main">
            <div className="ws-location">
              <div className="ws-menu">
                <Dialog open={open} onOpenChange={setOpen}>
                  <DialogTrigger asChild>
                    <button type="button" className="ws-button ws-button-outline ws-menu-trigger" aria-label={menuLabel}>
                      <AlignLeft size={18} aria-hidden="true" /><span>Menu</span>
                    </button>
                  </DialogTrigger>
                  <DialogContent className="ws-rail ws-drawer left-0 top-0 block h-[100dvh] max-h-none w-[min(340px,100vw)] max-w-none translate-x-0 translate-y-0 overflow-y-auto overscroll-contain rounded-none border-0 sm:max-h-none sm:rounded-none [&>button]:h-10 [&>button]:w-10 [&>button]:right-3 [&>button]:top-3 [&>button]:flex [&>button]:items-center [&>button]:justify-center">
                    <DialogTitle className="sr-only">{menuTitle}</DialogTitle>
                    <DialogDescription className="sr-only">Open another section of your FreshPick workspace.</DialogDescription>
                    <WorkspaceBrand href={home} label={label} onClick={() => setOpen(false)} />
                    {navigation(() => setOpen(false))}
                  </DialogContent>
                </Dialog>
              </div>
              <div className="ws-location-text">
                <span>{label}</span>
                <span className="ws-current">{section}</span>
              </div>
            </div>
            {actions && <div className="ws-topbar-actions">{actions}</div>}
          </div>
          {mobileLinks && <div className="ws-mobile-links">{mobileLinks}</div>}
        </header>
        <div id="workspace-content" tabIndex={-1} className="ws-content">{children}</div>
      </div>
    </div>
  );
}
