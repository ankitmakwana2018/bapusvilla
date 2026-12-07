# Architecture rules
- Allow full user-directory reads only through authenticated admin RLS policies; use the shared role-priority helper in the directory so multi-role admins are identified consistently.
- Load the official Razorpay checkout script through a shared retryable, timeout-bounded loader so concurrent requests and temporary failures cannot strand the payment button.
- Keep room allocation and extra-bed calculations in a shared pure helper used by both booking screens; enforce the same capacity and total rules on booking insertion in the database so client input cannot bypass them.
- Store room count, guest allocation, and extra-bed total on each booking so multi-room reservations remain readable without recalculating historical rates.
- Keep meal pricing in a shared pure helper and enforce it on booking insertion; preserve meal price/quantity snapshots so historical bills do not change with room settings.
- Resume cancelled reservations in the existing booking form and save through an ownership-checked atomic RPC; reprice edited booking inputs with the shared database pricing trigger to avoid duplicates and client-controlled totals.
- Change user roles, active status, and deletions only through the admin-manage-user function, which verifies the caller is an admin and refuses self-changes; clients have no direct write path to roles or account status, preventing privilege escalation.
