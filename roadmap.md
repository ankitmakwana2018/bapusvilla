# Razorpay checkout recovery
- [x] Add bounded SDK retries and reset Pay Now after checkout closes.
- [x] Verify retry recovery and signed-in checkout opening with a temporary booking; no charge made and test booking removed.

# Resume booking edits
- [x] Open the booking page with cancelled booking details filled in.
- [x] Save edits and reconfirm the same reservation with recalculated totals.
- [x] Test the signed-in resume, edit, save, and refresh flow.

# Booking property details
- [x] Hide property address, map, and contact details until payment is confirmed; test paid and unpaid states.

# Meal options
- [x] Add room meal availability and prices to creation/edit forms.
- [x] Add guest meal selections, complimentary breakfast, and server-enforced totals (per guest per day confirmed).
- [x] Display saved meals in guest/admin billing and verify the signed-in flow.

# Extra guest pricing
- [x] Store extra-bed nightly prices in all room creation/edit flows.
- [x] Apply one-extra-guest-per-room limits and offer additional rooms with guest allocation.
- [x] Save and display room counts, guest splits, and extra-bed charges; enforce new booking totals on the server.
- [x] Test pricing rules and the signed-in booking flow.