# Admin user management
- [x] Add role change, activate/deactivate, and delete controls to the Users page (admin-only, enforced in the backend).
- [x] Verify each action in the signed-in admin screen (temporary test user, since removed).

# Admin user directory
- [x] Allow admins to read all profiles and roles while keeping other accounts limited to their own records.
- [x] Use consistent role priority and request only the profile fields shown on the Users page.
- [x] Verify six users appear for the admin after refresh and anonymous access cannot read profiles or roles.

# Property approval admin
- [x] Assign ankit.makwana2018@gmail.com the admin role while retaining property-owner access.
- [x] Support multiple roles during sign-in and allow admins to review every host's pending properties.
- [x] Verify the pending Test_vallabh property and Publish action appear in the selected admin's approval screen.

# Hostinger full-stack migration
- [x] Document frontend, backend, payment, email, and database environment variables for moving everything to Hostinger.
- [x] Confirm hosting plan: Web/Cloud hosting can serve the frontend but cannot run the current backend stack.
- [ ] Choose between keeping the backend on Lovable Cloud or upgrading to a Hostinger VPS for a complete self-hosted move; awaiting the user's decision.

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

# Cancellation refunds and commission pricing
- [x] Guest cancellation of confirmed bookings with policy popup, live refund breakdown and saved refund amount (50%/30% from the full amount paid, per the user's answer).
- [x] Admin cancellation of confirmed/paid bookings with a chosen refund percentage.
- [x] Admin commission percentage on property approval with live price preview; guests see the final listed price everywhere (commission on rooms, extra beds and meals, per the user's answer).
- [x] Verify refund and commission totals in the signed-in screens (temporary bookings removed, test commission reset to 0%).
- [ ] Refund money is recorded but not sent back through Razorpay automatically; awaiting the user's decision on automatic payouts.
