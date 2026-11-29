'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Search, MoreHorizontal, Edit, Trash2, Eye, Mail, RefreshCw } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { SupplierDialog } from '@/components/admin/suppliers/SupplierDialog';
import { AdminMessageSender } from '@/components/admin/AdminMessageSender';
import { toast } from 'sonner';
import { authenticatedApiFetch } from '@/lib/api/authenticated-fetch';
import { useAdminQueue } from '@/components/admin/useAdminQueue';
import { QueueFeedback } from '@/components/admin/QueueFeedback';
import { WorkspaceHero } from '@/components/workspace/WorkspaceContent';

interface Supplier {
  _id: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  status: 'active' | 'inactive';
  applicationStatus?:string;reviewVersion?:number;makerPublished?:boolean;reviewedAt?:string|null;
  createdAt: string;
}

export function SuppliersPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const params = new URLSearchParams({ page: String(page), limit: '20', ...(search && { search }) });
  const queue = useAdminQueue<Supplier>(`/api/admin/suppliers?${params}`, 'suppliers');
  const { items, loading } = queue;
  const pagination = { page, limit: 20, total: queue.total, pages: queue.pages };
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [isViewOpen, setIsViewOpen] = useState(false);

  const fetchItems = queue.reload;

  const handleEdit = (s: Supplier) => { setEditing(s); setIsDialogOpen(true); };
  const handleView = (s: Supplier) => { setEditing(s); setIsViewOpen(true); };
  const handleDelete = async (id: string) => {
    if (!confirm('Delete this supplier?')) return;
    try {
      const res = await authenticatedApiFetch(`/api/admin/suppliers/${id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || 'Failed to delete supplier');
      toast.success('Supplier deleted');
      setPage(1);fetchItems();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete supplier');
    }
  };

  const [messageOpen, setMessageOpen] = useState(false);

  const handleMessage = (s: Supplier) => { setEditing(s); setMessageOpen(true); };

  const handleSaved = () => { setIsDialogOpen(false); setEditing(null); fetchItems(); };

  return (
    <div className="ws-stack">
      <WorkspaceHero title="Business directory" description="Manage owner records, linked listings and publishing status." action={
        <>
          <Link href="/admin/supplier-applications" className="ws-button ws-button-primary">Review applications</Link>
          <button type="button" className="ws-button ws-button-outline" onClick={() => { setEditing(null); setIsDialogOpen(true); }}>
            <Plus size={17} aria-hidden="true" /> Add business record
          </button>
        </>
      } />

      <Card className="ws-card">
        <CardHeader>
          <CardTitle>Business records</CardTitle>
          <CardDescription>Approved, pending and historical business records</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input aria-label="Search businesses" type="search" placeholder="Search businesses..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="min-h-11 pl-10" />
            </div>
            <Button variant="outline" onClick={fetchItems} disabled={loading}><RefreshCw size={16} aria-hidden="true" /> Refresh</Button>
          </div>

          {queue.error ? <QueueFeedback loading={false} error={queue.error} retry={fetchItems} /> : loading ? (
            <div className="flex items-center justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>
          ) : (
            <>
              <Table className="ws-responsive-table" role="table">
                <TableHeader role="rowgroup">
                  <TableRow role="row">
                    <TableHead scope="col">Name</TableHead>
                    <TableHead>Controls</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Approval &amp; visibility</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody role="rowgroup">
                  {items.map((s) => (
                    <TableRow key={s._id} role="row">
                      <TableCell className="ws-table-primary font-medium">
                        {s.name}
                        <Link href={`/admin/product-listings?business=${encodeURIComponent(s._id)}`} className="mt-1 block whitespace-nowrap text-xs font-semibold text-brand-green underline">View product listings</Link>
                      </TableCell>
                      <TableCell className="ws-table-actions">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-11 w-11 p-0" aria-label={`Open controls for ${s.name}`}>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleView(s)}>
                              <Eye className="h-4 w-4 mr-2" /> View
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleEdit(s)}>
                              <Edit className="h-4 w-4 mr-2" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleMessage(s)}>
                              <Mail className="h-4 w-4 mr-2" /> Message
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDelete(s._id)} className="text-red-600">
                              <Trash2 className="h-4 w-4 mr-2" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                      <TableCell data-label="Contact">{s.contactName}</TableCell>
                      <TableCell data-label="Email">{s.email}</TableCell>
                      <TableCell data-label="Phone">{s.phone}</TableCell>
                      <TableCell data-label="Visibility">
                        <div className="grid gap-1"><Badge variant={s.applicationStatus==='approved'?'secondary':'outline'}>{s.applicationStatus==='pending'?'Awaiting review':s.applicationStatus||'Unknown'}</Badge><span className="text-xs text-muted-foreground">{s.status==='active'&&s.applicationStatus==='approved'?(s.makerPublished?'Published':'Private page'):'Publishing disabled'}</span>{!s.reviewedAt&&<span className="text-xs text-muted-foreground">No recorded review</span>}<Link href={`/admin/supplier-applications?business=${encodeURIComponent(s._id)}`} className="text-xs font-semibold text-brand-green underline">{s.applicationStatus === 'pending' ? 'Review / approve' : 'Review application'}</Link></div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {items.length === 0 && <div className="text-center py-8 text-muted-foreground">No suppliers found</div>}

              {pagination.pages > 1 && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm text-foreground">
                    Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} suppliers
                  </div>
                  <div className="flex space-x-2">
                    <Button variant="outline" onClick={() => setPage(page - 1)} disabled={page <= 1}>Previous</Button>
                    <Button variant="outline" onClick={() => setPage(page + 1)} disabled={page >= pagination.pages}>Next</Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <SupplierDialog open={isDialogOpen} onOpenChange={setIsDialogOpen} supplier={editing} onSave={handleSaved} />
      <SupplierDialog open={isViewOpen} onOpenChange={setIsViewOpen} supplier={editing} onSave={handleSaved} readOnly />

      {editing && (
        <AdminMessageSender
          open={messageOpen}
          onOpenChange={setMessageOpen}
          supplierId={editing._id}
          recipientName={editing.name}
        />
      )}
    </div>
  );
}
