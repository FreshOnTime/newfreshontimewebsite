'use client';

import Link from 'next/link';
import { ArrowUpRight, LogOut, UserRound } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import NotificationsBell from './NotificationsBell';

export function AdminHeader() {
  const { user, logout } = useAuth();
  const accountName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Administrator';

  return <>
    <Link href="/" className="ws-button ws-button-outline ws-site-action">View site <ArrowUpRight size={15} aria-hidden="true" /></Link>
    <NotificationsBell />
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="ws-button ws-button-icon ws-avatar" aria-label="Admin account and settings">
          <UserRound size={19} aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 max-w-[calc(100vw-24px)]">
        <DropdownMenuLabel className="break-words">
          <span className="block">{accountName}</span>
          <span className="block text-xs font-normal text-muted-foreground">Administrator</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link href="/profile" className="min-h-11">Account details</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link href="/admin/audit-logs" className="min-h-11">Audit trail</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link href="/admin/notifications" className="min-h-11">Send notifications</Link></DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void logout()} className="min-h-11 text-destructive">
          <LogOut size={16} aria-hidden="true" /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </>;
}
