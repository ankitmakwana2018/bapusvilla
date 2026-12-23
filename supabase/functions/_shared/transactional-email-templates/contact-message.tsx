import * as React from 'npm:react@18.3.1';
import { Body, Container, Head, Heading, Html, Preview, Text } from 'npm:@react-email/components@0.0.22';
import type { TemplateEntry } from './registry.ts';

const topics: Record<string, string> = { booking: 'Booking Inquiry', general: 'General Question', feedback: 'Feedback', partnership: 'Partnership' };
interface Props { name?: string; email?: string; phone?: string; subject?: string; message?: string }
const ContactMessage = ({ name, email, phone, subject, message }: Props) => (
  <Html lang="en" dir="ltr">
    <Head /><Preview>A visitor sent a message through the BapusVilla contact page.</Preview>
    <Body style={{ backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif', color: '#1b322a' }}>
      <Container style={{ maxWidth: '600px', padding: '28px' }}>
        <Text style={{ color: '#d77342', fontWeight: 'bold' }}>BapusVilla</Text>
        <Heading>New contact message</Heading>
        <Text>Name: {name || 'Not provided'}</Text>
        <Text>Email: {email || 'Not provided'}</Text>
        <Text>Phone: {phone || 'Not provided'}</Text>
        <Text>Topic: {topics[subject || ''] || 'General Question'}</Text>
        <Text style={{ whiteSpace: 'pre-wrap', lineHeight: '24px' }}>{message || 'No message provided.'}</Text>
        <Text>Reply to this email to respond directly to the visitor.</Text>
      </Container>
    </Body>
  </Html>
);
export const template = {
  component: ContactMessage,
  subject: 'BapusVilla — New contact message',
  displayName: 'Contact message',
  to: 'info@bapusvilla.com',
  previewData: { name: 'Example Visitor', email: 'visitor@example.com', phone: '84110 31865', subject: 'general', message: 'I would like more information about a stay.' },
} satisfies TemplateEntry;
