import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';

const pageSize = 20;
const topics: Record<string, string> = { booking: 'Booking Inquiry', general: 'General Question', feedback: 'Feedback', partnership: 'Partnership' };

export default function AdminContactMessages() {
  const [page, setPage] = useState(0);
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['admin-contact-messages', page],
    queryFn: async () => {
      const { data, count, error } = await supabase.from('contact_submissions')
        .select('id,created_at,name,email,phone,subject,message,email_status', { count: 'exact' })
        .order('created_at', { ascending: false }).order('id', { ascending: false })
        .range(page * pageSize, (page + 1) * pageSize - 1);
      if (error) throw error;
      return { messages: data, count: count ?? 0 };
    },
  });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="font-serif text-3xl font-semibold">Contact Messages</h1><p className="text-muted-foreground">Messages from the contact page, newest first.</p></div>
        <Button variant="outline" onClick={() => refetch()}>Refresh Messages</Button>
      </div>
      {isPending && <p>Loading messages...</p>}
      {error && <p role="alert" className="text-destructive">Unable to load messages. Please try refreshing.</p>}
      {data?.messages.length === 0 && <p>No contact messages yet.</p>}
      {data?.messages.map((message) => (
        <article key={message.id} className="rounded-xl border border-border bg-card p-4 sm:p-6 space-y-3 min-w-0">
          <div className="flex flex-wrap justify-between gap-2">
            <h2 className="text-lg font-semibold break-words">{message.name} — {topics[message.subject]}</h2>
            <time className="text-sm text-muted-foreground" dateTime={message.created_at}>{new Date(message.created_at).toLocaleString()}</time>
          </div>
          <div className="flex flex-col gap-1 text-sm break-words">
            <a className="text-primary underline break-all" href={`mailto:${encodeURIComponent(message.email)}`}>{message.email}</a>
            {message.phone && <a className="text-primary underline" href={`tel:${message.phone.replace(/[^+0-9]/g, '')}`}>{message.phone}</a>}
          </div>
          <p className="whitespace-pre-wrap break-words">{message.message}</p>
          <p className="text-sm text-muted-foreground">Email notification: {message.email_status}</p>
        </article>
      ))}
      {data && data.count > pageSize && <div className="flex items-center gap-3">
        <Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
        <span>Page {page + 1}</span>
        <Button variant="outline" disabled={(page + 1) * pageSize >= data.count} onClick={() => setPage(page + 1)}>Next</Button>
      </div>}
    </div>
  );
}
