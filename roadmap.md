# Contact page and messages
- [x] Update contact details and replace the map placeholder.
- [x] Store validated messages privately and email info@bapusvilla.com.
- [x] Add admin message access and verify a real test submission and send; test entry removed.

# Responsive layouts
- [x] Audit public, account, host, and admin pages at phone, tablet, and desktop widths.
- [x] Fix mobile navigation, overflowing filters, cramped search fields, host steps, and admin navigation.
- [x] Verify layouts and interactions in the running app at 280, 320, 375, 768, 1024, 1280, and 1920px widths.

# Public property catalog
- [x] Remove sample listing cards and sample detail/room fallbacks from public pages.
- [x] Verify real property navigation, sample links, and empty/error catalogs on mobile.

# Property review notifications
- [x] Notify active admins when an approved or published property returns to Pending Review.
- [x] Verify unread counts, property navigation, saved read state, recipient isolation and duplicate prevention; temporary fixtures removed.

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
- [x] Saved refunds are sent back through Razorpay automatically on cancellation, with status shown to guest and admin and an admin retry.

# Automatic refunds and booking emails
- [x] Send the saved refund through Razorpay after guest/admin cancellation; lock payment and refund fields against direct edits.
- [x] Build guest emails (booking received, confirmed, payment received, cancelled/refund) with an admin copy, sent once per event.
- [x] Verify cancellation, refund status, retry and protections with temporary bookings (removed).
- [ ] A real Razorpay refund has not been exercised: it needs a booking paid online through Razorpay.
- [x] Connect all five booking notifications and admin copies to the configured Lovable email sender.
- [ ] Live inbox delivery awaits DNS verification of notify.bapusvilla.com.

# AI daily booking summary
- [x] Add active-admin-only daily booking aggregates and a shared saved summary for each date.
- [x] Connect AI Gateway streaming generation to the admin dashboard with India-time dates and clear snapshot totals.
- [x] Verify real AI summary generation, saved reloads without another AI call, exact snapshot totals, empty days, and anonymous rejection; active-admin access rules pass automated tests.

# Admin reports
- [x] Reports page in the admin panel: bookings, sales, refunds, net revenue, tax, commission (admin only), unpaid and room nights for a chosen period, by date booked or check-in date.
- [x] Breakdowns by month, property, area, room type and status, each downloadable, plus a full booking list download.
- [x] Verified as the signed-in admin: totals match the database, both downloads work, empty ranges show no data.

# Lovable booking email sender
- [x] Add branded previews for booking, confirmation, payment, cancellation and refund emails.
- [x] Verify sender integration, event deduplication and suppression; deploy all sending functions (20 tests pass; all five templates render and escape recipient data).

# Account settings, booking alerts, owner pricing and admin discount
- [x] Account Settings page: edit name, phone and email, and change password.
- [x] New booking requests notify the property owner and admin (bell with unread count, plus email).
- [x] Owner and admin can confirm or reject pending bookings; owners see only their base price, admins the full breakdown.
- [x] Admin can lower the final price when confirming (discount from the admin commission, per the user's answer); guest pays the discounted amount.
- [x] Verified as the signed-in admin: account page, bell, confirm with discount, guest sees discounted price (temporary booking removed).
- [ ] Not yet checked in the running app: the owner-only view, a real email or password change, and the owner email reaching an inbox.
