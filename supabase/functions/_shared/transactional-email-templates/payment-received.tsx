import { createBookingTemplate } from './booking-notice.tsx'
import type { TemplateEntry } from './registry.ts'

export const template = createBookingTemplate('payment_received') satisfies TemplateEntry
