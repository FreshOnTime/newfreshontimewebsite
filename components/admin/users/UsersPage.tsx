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
import { UserDialog } from '@/components/admin/users/UserDialog';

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
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-normal text-foreground">Users</h1>
          <p className="mt-2 text-muted-foreground">
            Manage every account on the platform, including customers, suppliers, staff and administrators.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setIsDialogOpen(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          Add user
        </Button>
      </div>

      <Card>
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
            <div className="relative max-w-sm flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search name, email, phone or account ID..."
                value={search}
                aria-label="Search users"
                type="search"
                maxLength={120}
                onChange={event => setSearch(event.target.value)}
                className="pl-10"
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
              className="rounded-md border bg-background px-3 py-2 text-sm"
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
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Account</TableHead>
                    <TableHead>Actions</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => (
                    <TableRow key={user._id}>
                      <TableCell className="min-w-40 font-medium">
                        {user.firstName} {user.lastName || ''}
                        <div title={user.userId} className="max-w-36 truncate font-mono text-xs text-muted-foreground">{user.userId}</div>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0" aria-label={`Open actions for ${user.firstName} ${user.lastName ?? ""}`.trim()}>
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
                            <DropdownMenuItem className="text-red-600" onClick={() => deleteUser(user)}>
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                      <TableCell>{user.email || '-'}</TableCell>
                      <TableCell>{user.phoneNumber || '-'}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {[...new Set([user.role, ...(user.secondaryRoles ?? [])])].map(role =>
                            <Badge className="whitespace-nowrap" variant="secondary" key={role}>{role.replaceAll('_', ' ')}</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {user.isBanned ? (
                          <Badge variant="destructive">Banned</Badge>
                        ) : (
                          <Badge>Active</Badge>
                        )}
                      </TableCell>
                      <TableCell>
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
