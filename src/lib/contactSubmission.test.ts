import { describe, expect, it } from 'vitest';
import { contactSchema } from '../../supabase/functions/submit-contact/schema';

const valid = { name: 'Visitor', email: 'visitor@example.com', phone: '84110 31865', subject: 'general', message: 'I would like information about a stay.', website: '' };
describe('contact message validation shared by browser and server', () => {
  it('accepts the contact fields and trims them', () => {
    const parsed = contactSchema.parse({ ...valid, name: ' Visitor ', message: ' Hello ' });
    expect(parsed.name).toBe('Visitor');
    expect(parsed.message).toBe('Hello');
  });
  it('requires a name, email, topic and message', () => {
    for (const field of ['name', 'email', 'subject', 'message']) expect(contactSchema.safeParse({ ...valid, [field]: '' }).success).toBe(false);
  });
  it('accepts an optional phone and rejects invalid phone characters', () => {
    expect(contactSchema.safeParse({ ...valid, phone: '' }).success).toBe(true);
    expect(contactSchema.safeParse({ ...valid, phone: '<script>' }).success).toBe(false);
  });
  it('limits visitor input lengths', () => {
    for (const [field, max] of [['name', 100], ['email', 255], ['phone', 30], ['message', 3000], ['website', 200]] as const) {
      expect(contactSchema.safeParse({ ...valid, [field]: 'x'.repeat(max + 1) }).success).toBe(false);
    }
  });
  it('rejects an arbitrary recipient or template sent by a caller', () => {
    expect(contactSchema.safeParse({ ...valid, to: 'attacker@example.com' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...valid, template: 'booking-created' }).success).toBe(false);
  });
  it('rejects email and name header injection', () => {
    expect(contactSchema.safeParse({ ...valid, email: 'visitor@example.com\r\nBcc:other@example.com' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...valid, name: 'Visitor\r\nInjected' }).success).toBe(false);
  });
});
