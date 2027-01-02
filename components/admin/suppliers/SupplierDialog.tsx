'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { authenticatedApiFetch } from '@/lib/api/authenticated-fetch';

const schema = z.object({
  name: z.string().min(1, 'Required'),
  contactName: z.string().min(1, 'Required'),
  email: z.union([z.string().email('Invalid email'),z.literal('')]),
  phone: z.string().trim().max(32),
  address: z.object({
    street: z.string().max(200),
    city: z.string().trim().max(100),
    state: z.string().max(100),
    zipCode: z.string().max(30),
    country: z.string().min(1, 'Required'),
  }),
  status: z.enum(['active','inactive']).default('inactive'),
});

type FormData = z.infer<typeof schema>;

interface Supplier { _id?: string; name: string; contactName: string; email: string; phone: string; address: { street: string; city: string; state: string; zipCode: string; country: string; }; status: 'active' | 'inactive'; applicationStatus?:string; reviewVersion?:number; }

export function SupplierDialog({ open, onOpenChange, supplier, onSave, readOnly = false }: { open: boolean; onOpenChange: (o: boolean) => void; supplier?: Partial<Supplier> | null; onSave: () => void; readOnly?: boolean; }) {
  const isEditing = !!supplier?._id;
  const [loading, setLoading] = useState(false);
  const form = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: { name: '', contactName: '', email: '', phone: '', address: { street: '', city: '', state: '', zipCode: '', country: 'Sri Lanka' }, status: 'inactive' } });

  useEffect(() => {
    if (supplier) {
      form.reset({ name: supplier.name, contactName: supplier.contactName, email: supplier.email ?? '', phone: supplier.phone, address: {street:'',city:'',state:'',zipCode:'',country:'Sri Lanka',...supplier.address}, status: supplier.status });
    } else {
      form.reset({ name: '', contactName: '', email: '', phone: '', address: { street: '', city: '', state: '', zipCode: '', country: 'Sri Lanka' }, status: 'inactive' });
    }

  }, [supplier, form, readOnly, open]);

  const submit = async (data: FormData) => {
    if (readOnly || loading) return;
    if (!isEditing && !data.email) {form.setError('email',{message:'Email is required for a new record'});return;}
    // Records made through vendor onboarding can have no phone or city yet. Editing one must still be possible.
    if (!data.phone && (!isEditing || supplier?.phone)) {form.setError('phone',{message:'Required'});return;}
    if (data.phone && data.phone.length < 3) {form.setError('phone',{message:'Enter a valid phone number'});return;}
    if (!data.address.city && (!isEditing || supplier?.address?.city)) {form.setError('address.city',{message:'Required'});return;}
    try {
      setLoading(true);
      const res = await authenticatedApiFetch(isEditing ? `/api/admin/suppliers/${supplier!._id}` : '/api/admin/suppliers', {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({...data,...(isEditing?{reviewVersion:supplier?.reviewVersion}: {})}),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to save business');
      }
      toast.success(`Business ${isEditing ? 'updated' : 'created'} successfully`);
      onSave();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save business');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{readOnly ? 'Business details' : isEditing ? 'Edit business' : 'Add business record'}</DialogTitle>
          <DialogDescription>{readOnly ? 'View the business identity and account status.' : isEditing ? 'Update the business identity and contact details.' : 'Create a private business record for review. This does not create a login.'}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField name="name" control={form.control} render={({ field }) => (<FormItem><FormLabel>Business name *</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)} />
              <FormField name="contactName" control={form.control} render={({ field }) => (<FormItem><FormLabel>Contact person *</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)} />
              <FormField name="email" control={form.control} render={({ field }) => (<FormItem><FormLabel>Email {isEditing?'(optional)':'*'}</FormLabel><FormControl><Input type="email" {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)} />
              <FormField name="phone" control={form.control} render={({ field }) => (<FormItem><FormLabel>Phone *</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)} />
              <FormField name="address.street" control={form.control} render={({ field }) => (<FormItem><FormLabel>Street (optional)</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)} />
              <FormField name="address.city" control={form.control} render={({ field }) => (<FormItem><FormLabel>City *</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)} />
              <FormField name="address.state" control={form.control} render={({ field }) => (<FormItem><FormLabel>State / province (optional)</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)} />
              <FormField name="address.zipCode" control={form.control} render={({ field }) => (<FormItem><FormLabel>Postal code (optional)</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)} />
              <FormField name="address.country" control={form.control} render={({ field }) => (<FormItem><FormLabel>Country *</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField name="status" control={form.control} render={({ field }) => (
                <FormItem>
                  <FormLabel>Account status</FormLabel>{(!isEditing||supplier?.applicationStatus!=='approved')&&<p className="text-xs text-muted-foreground">Approve the business in Business Applications before activating it.</p>}
                  <FormControl>
                    <Select disabled={readOnly || loading} value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active" disabled={!isEditing || supplier?.applicationStatus!=='approved'}>Active (approved businesses only)</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>Close</Button>
              {!readOnly && (
                <Button type="submit" disabled={loading}>{loading ? 'Saving...' : (isEditing ? 'Update' : 'Create')}</Button>
              )}
            </DialogFooter>
          </form>
        </Form>

      </DialogContent>
    </Dialog>
  );
}
