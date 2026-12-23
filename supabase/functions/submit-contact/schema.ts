import { z } from 'zod';

export const contactSchema = z.object({
  name: z.string().trim().min(1, 'Please enter your name.').max(100, 'Name must be at most 100 characters.').regex(/^[^\r\n\x00-\x1F\x7F]+$/, 'Please enter a valid name.'),
  email: z.string().trim().email('Please enter a valid email address.').max(255),
  phone: z.string().trim().max(30).regex(/^[0-9+() .-]*$/, 'Please enter a valid phone number.').default(''),
  subject: z.enum(['booking', 'general', 'feedback', 'partnership'], { errorMap: () => ({ message: 'Please select a topic.' }) }),
  message: z.string().trim().min(1, 'Please enter your message.').max(3000, 'Message must be at most 3000 characters.'),
  website: z.string().max(200).default(''),
}).strict();
