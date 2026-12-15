'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, MoreHorizontal, Edit, Trash2, Eye } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { authenticatedApiFetch } from '@/lib/api/authenticated-fetch';
import { useAdminQueue } from '@/components/admin/useAdminQueue';
import { QueueFeedback, QueuePager } from '@/components/admin/QueueFeedback';
import { AdminMessageSender } from '@/components/admin/AdminMessageSender';
import SupportEmailComposer from '@/components/admin/SupportEmailComposer';
import {Dialog,DialogContent,DialogHeader,DialogTitle} from '@/components/ui/dialog';
import { UserDialog } from '@/components/admin/users/UserDialog';
import { WorkspaceHero } from '@/components/workspace/WorkspaceContent';

type IUser = {
  _id: string;
  userId: string;
  firstName: string;
  lastName?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  role: string;
  secondaryRoles?: string[];
  isBanned?: boolean;
  isEmailVerified?: boolean;
  createdAt?: string;
};

const roles = [
  'customer', 'supplier', 'admin', 'manager', 'delivery_staff',
  'customer_support', 'marketing_specialist', 'order_processor', 'inventory_manager',
];

export function UsersPage() {
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [readOnlyOpen, setReadOnlyOpen] = useState(false);
  const [messageUser,setMessageUser]=useState<IUser|null>(null);
  const [emailUser,setEmailUser]=useState<IUser|null>(null);
  const [editing, setEditing] = useState<IUser | null>(null);
  const params = new URLSearchParams({
    page: String(page), limit: '20',
    ...(appliedSearch && { search: appliedSearch }),
    ...(role && { role }),
  });
  const { items: users, loading, error: loadError, total, pages, reload } = useAdminQueue<IUser>(`/api/admin/users?${params}`, 'users');

  const onSaved = () => {
    setIsDialogOpen(false);
    setEditing(null);
    reload();
  };

  const deleteUser = async (user: IUser) => {
    if (!confirm(`Delete ${user.firstName} ${user.lastName || ''}? This cannot be undone.`)) return;

    try {
      const res = await authenticatedApiFetch(`/api/admin/users/${user._id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const response = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(response.error || 'Delete failed');

      toast.success('User deleted');
      if (users.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        reload();
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete user');
    }
  };

  return (
    <div className="ws-stack">
      <WorkspaceHero title="Users" description="Find and manage customers, business owners, staff and administrators." action={
        <button type="button" className="ws-button ws-button-primary" onClick={() => { setEditing(null); setIsDialogOpen(true); }}>
          <Plus size={17} aria-hidden="true" /> Add user
        </button>
      } />

      <Card className="ws-card">
        <CardHeader>
          <CardTitle>All users</CardTitle>
          <CardDescription>
            {loading ? 'Loading accounts…' : loadError ? 'Account count unavailable' : `${total} matching ${total === 1 ? 'account' : 'accounts'}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="mb-6 flex flex-wrap items-center gap-3" onSubmit={(event) => {
            event.preventDefault();
            setAppliedSearch(search.trim());
            setPage(1);
          }}>
            <div className="relative w-full sm:w-auto sm:max-w-sm sm:flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search name, email, phone or account ID..."
                value={search}
                aria-label="Search users"
                type="search"
                maxLength={120}
                onChange={event => setSearch(event.target.value)}
                className="min-h-11 pl-10"
              />
            </div>
            <Button type="submit" variant="outline">Search</Button>
            <select
              aria-label="Filter by role"
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setPage(1);
              }}
              className="min-h-11 rounded-md border bg-background px-3 py-2 text-sm"
            >
              <option value="">All roles</option>
              {roles.map((item) => (
                <option key={item} value={item}>
                  {item.replaceAll('_', ' ')}
                </option>
              ))}
            </select>
          </form>

          {loadError ? <QueueFeedback loading={false} error={loadError} retry={reload}/> : loading ? (
            <div role="status" className="flex items-center justify-center py-8">
              <div aria-hidden="true" className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" /><span className="sr-only">Loading accounts</span>
            </div>
          ) : (
            <>
              <Table className="ws-responsive-table" role="table">
                <TableHeader role="rowgroup">
                  <TableRow role="row">
                    <TableHead scope="col">Account</TableHead>
                    <TableHead>Actions</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody role="rowgroup">
                  {users.map((user) => (
                    <TableRow key={user._id} role="row">
                      <TableCell className="ws-table-primary font-medium">
                        {user.firstName} {user.lastName || ''}
                        <div title={user.userId} className="max-w-36 truncate font-mono text-xs text-muted-foreground">{user.userId}</div>
                      </TableCell>
                      <TableCell className="ws-table-actions">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-11 w-11 p-0" aria-label={`Open actions for ${user.firstName} ${user.lastName ?? ""}`.trim()}>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => {
                                setEditing(user);
                                setReadOnlyOpen(true);
                              }}
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => {
                                setEditing(user);
                                setIsDialogOpen(true);
                              }}
                            >
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem disabled={user.isBanned} onClick={()=>setMessageUser(user)}>Send in-app message</DropdownMenuItem>
                            <DropdownMenuItem disabled={user.isBanned||!user.isEmailVerified||!user.email} onClick={()=>setEmailUser(user)}>Send support email</DropdownMenuItem>
                            <DropdownMenuItem className="text-red-600" onClick={() => deleteUser(user)}>
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                      <TableCell data-label="Email">{user.email || '–'}</TableCell>
                      <TableCell data-label="Phone">{user.phoneNumber || '–'}</TableCell>
                      <TableCell data-label="Role">
                        <div className="flex flex-wrap gap-1">
                          {[...new Set([user.role, ...(user.secondaryRoles ?? [])])].map(role =>
                            <Badge className="whitespace-nowrap" variant="secondary" key={role}>{role.replaceAll('_', ' ')}</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell data-label="Status">
                        {user.isBanned ? (
                          <Badge variant="destructive">Banned</Badge>
                        ) : (
                          <Badge>Active</Badge>
                        )}
                      </TableCell>
                      <TableCell data-label="Created">
                        {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {users.length === 0 && (
                <div className="py-8 text-center text-muted-foreground">No users found</div>
              )}

              {(page > 1 || pages > 1) && <QueuePager page={page} pages={pages} change={setPage} />}
            </>
          )}
        </CardContent>
      </Card>

      {messageUser&&<AdminMessageSender open onOpenChange={open=>{if(!open)setMessageUser(null)}} recipientId={messageUser._id} recipientName={[messageUser.firstName,messageUser.lastName].filter(Boolean).join(' ')}/>}
      {emailUser&&<Dialog open onOpenChange={open=>{if(!open)setEmailUser(null)}}><DialogContent className="max-h-[90vh] overflow-auto"><DialogHeader><DialogTitle>Support email</DialogTitle></DialogHeader><SupportEmailComposer recipientId={emailUser._id} recipientEmail={emailUser.email||''}/></DialogContent></Dialog>}
      <UserDialog
        open={isDialogOpen}
        onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) setEditing(null);
        }}
        user={editing ?? undefined}
        onSave={onSaved}
      />
      <UserDialog
        open={readOnlyOpen}
        onOpenChange={(open) => {
          setReadOnlyOpen(open);
          if (!open) setEditing(null);
        }}
        user={editing ?? undefined}
        onSave={onSaved}
        readOnly
      />
    </div>
  );
}
