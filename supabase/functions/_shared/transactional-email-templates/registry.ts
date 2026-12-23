import { template as contact_message } from './contact-message.tsx'
import { template as booking_created } from './booking-created.tsx'
import { template as booking_confirmed } from './booking-confirmed.tsx'
import { template as payment_received } from './payment-received.tsx'
import { template as booking_cancelled } from './booking-cancelled.tsx'
import { template as refund_processed } from './refund-processed.tsx'
import type { ComponentType } from 'npm:react@18.3.1'

export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

/**
 * Template registry — maps template names to their React Email components.
 * Import and register new templates here after creating them in this directory.
 *
 * Example:
 *   import { template as welcomeTemplate } from './welcome.tsx'
 *   // then add to TEMPLATES: 'welcome': welcomeTemplate
 */
export const TEMPLATES: Record<string, TemplateEntry> = {
  'contact-message': contact_message,
  'booking-created': booking_created,
  'booking-confirmed': booking_confirmed,
  'payment-received': payment_received,
  'booking-cancelled': booking_cancelled,
  'refund-processed': refund_processed,
}
