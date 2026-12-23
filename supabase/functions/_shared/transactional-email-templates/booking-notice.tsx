import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Heading, Html, Img, Preview, Section, Text } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

export type NoticeEvent = 'booking_created' | 'booking_confirmed' | 'payment_received' | 'booking_cancelled' | 'refund_processed'
export interface BookingNoticeProps {
  guestName?: string
  title?: string
  intro?: string
  extra?: string
  rows?: Array<{ label: string; value: string }>
  propertyRows?: Array<{ label: string; value: string }>
  bookingUrl?: string
  buttonText?: string
  forAdmin?: boolean
  forOwner?: boolean
}

const titles: Record<NoticeEvent, string> = {
  booking_created: 'Booking request received', booking_confirmed: 'Booking confirmed',
  payment_received: 'Payment received', booking_cancelled: 'Booking cancelled', refund_processed: 'Refund sent',
}
const subjects: Record<NoticeEvent, string> = {
  booking_created: 'We received your booking request', booking_confirmed: 'Your booking is confirmed',
  payment_received: 'Payment received for your booking', booking_cancelled: 'Your booking has been cancelled',
  refund_processed: 'Your refund is on its way',
}

export const BookingNotice = ({ guestName, title = 'Booking update', intro = 'There is an update to your BapusVilla booking.', extra, rows = [], propertyRows = [], bookingUrl = 'https://bapusvilla.lovable.app/my-bookings', buttonText = 'View booking', forAdmin = false, forOwner = false }: BookingNoticeProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{title} — BapusVilla</Preview>
    <Body style={{ margin: 0, backgroundColor: '#ffffff', color: '#1b322a', fontFamily: 'Inter, Arial, sans-serif' }}>
      <Container style={{ maxWidth: '600px', padding: '32px 24px' }}>
        <Img src="https://bapusvilla.lovable.app/favicon.png" alt="BapusVilla" width="64" height="64" />
        <Text style={{ fontWeight: 600 }}>BapusVilla</Text>
        <Heading style={{ fontFamily: 'Cormorant Garamond, Georgia, serif', fontSize: '30px' }}>{title}</Heading>
        <Text>{forAdmin ? 'Admin copy of a guest notification.' : forOwner ? 'Dear host,' : `Dear ${guestName || 'guest'},`}</Text>
        <Text style={{ lineHeight: '26px' }}>{intro}</Text>
        <Section style={{ backgroundColor: '#faf7f2', borderRadius: '8px', padding: '16px 20px' }}>
          {rows.map((row) => <Text key={row.label} style={{ margin: '10px 0', fontSize: '14px' }}><strong>{row.label}: </strong>{row.value}</Text>)}
        </Section>
        {propertyRows.length > 0 && <>
          <Heading as="h2" style={{ fontSize: '20px', marginTop: '24px' }}>Property Details</Heading>
          <Section style={{ backgroundColor: '#faf7f2', borderRadius: '8px', padding: '16px 20px' }}>
            {propertyRows.map((row) => <Text key={row.label} style={{ margin: '10px 0', fontSize: '14px' }}><strong>{row.label}: </strong>{row.value}</Text>)}
          </Section>
        </>}
        {extra && <Text style={{ lineHeight: '26px' }}>{extra}</Text>}
        <Section style={{ margin: '24px 0' }}>
          <Button href={bookingUrl} style={{ backgroundColor: '#d77742', color: '#ffffff', borderRadius: '8px', padding: '12px 24px', textDecoration: 'none' }}>{buttonText}</Button>
        </Section>
        <Text style={{ fontSize: '13px', color: '#66786e' }}>Thank you for choosing BapusVilla. This is an automated booking update.</Text>
      </Container>
    </Body>
  </Html>
)

export function createBookingTemplate(event: NoticeEvent): TemplateEntry {
  const title = titles[event]
  return {
    component: (props: BookingNoticeProps) => <BookingNotice {...props} title={props.forOwner ? 'New booking request' : title} />,
    subject: (data) => data.forAdmin ? `[Admin] ${subjects[event]}` : data.forOwner ? 'New booking request for your property' : subjects[event],
    displayName: title,
    previewData: {
      guestName: 'Sample guest', intro: `This is a preview of your ${title.toLowerCase()} email.`,
      ...(event === 'payment_received' ? { propertyRows: [
        { label: 'Property name', value: 'Sample villa' }, { label: 'Address', value: '123 Sample Road, Goa, India' },
        { label: 'Contact phone', value: '+91 00000 00000' }, { label: 'Contact email', value: 'host@example.com' },
        { label: 'Room type', value: 'Suite' }, { label: 'Rooms booked', value: '1' },
      ] } : {}),
      rows: [{ label: 'Booking ID', value: 'PREVIEW' }, { label: 'Property', value: 'Sample villa' }, { label: 'Total amount', value: '₹11,800' },
        ...(event === 'booking_cancelled' || event === 'refund_processed' ? [{ label: 'Refund', value: '₹10,000' }] : [])],
    },
  }
}
