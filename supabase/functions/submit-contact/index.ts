import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { contactSchema } from './schema.ts';
import { sendTemplateEmail } from '../_shared/transactional-email-templates/send-email.ts';

const respond = (body: Record<string, unknown>, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
});

// Public visitor form: accepts validated contact details only, never a recipient or template.
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return respond({ error: 'Method not allowed.' }, 405);
  try {
    const body = await req.text();
    if (new TextEncoder().encode(body).length > 16000) return respond({ error: 'Message is too large.' }, 413);
    let input: unknown;
    try { input = JSON.parse(body); } catch { return respond({ error: 'Invalid message format.' }, 400); }
    const parsed = contactSchema.safeParse(input);
    if (!parsed.success) return respond({ error: parsed.error.issues[0].message }, 400);
    const { website, ...message } = parsed.data;
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const id = crypto.randomUUID();
    const { error } = await admin.from('contact_submissions').insert({ id, ...message, email_status: website ? 'spam' : 'pending' });
    if (error) return respond({ error: 'Unable to save your message. Please try again.' }, 500);
    if (website) return respond({ saved: true, emailed: true });
    let emailStatus = 'failed';
    try {
      const result = await sendTemplateEmail('contact-message', 'info@bapusvilla.com', {
        templateData: message, replyTo: message.email, idempotencyKey: `contact-message-${id}`,
      });
      emailStatus = result.sent ? 'sent' : result.reason === 'recipient_suppressed' ? 'suppressed' : 'failed';
    } catch {
      // The message remains available privately to admins if email delivery fails.
      console.error('Contact notification could not be sent.');
    }
    const { error: statusError } = await admin.from('contact_submissions').update({ email_status: emailStatus }).eq('id', id);
    if (statusError) console.error('Contact email status could not be recorded.');
    return respond({ saved: true, emailed: emailStatus === 'sent' });
  } catch {
    return respond({ error: 'Unable to submit your message. Please try again.' }, 500);
  }
});
