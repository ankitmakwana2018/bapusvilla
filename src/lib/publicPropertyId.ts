/** Sample slugs are not real property identifiers and must never open a booking widget. */
export function isPublicPropertyId(value: string | undefined): boolean {
  return !!value && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}