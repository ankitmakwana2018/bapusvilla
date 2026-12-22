import { createBookingTemplate } from './booking-notice.tsx'
import type { TemplateEntry } from './registry.ts'

export const template = createBookingTemplate('booking_cancelled') satisfies TemplateEntry
