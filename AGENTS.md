# Architecture rules
- Keep room allocation and extra-bed calculations in a shared pure helper used by both booking screens; enforce the same capacity and total rules on booking insertion in the database so client input cannot bypass them.
- Store room count, guest allocation, and extra-bed total on each booking so multi-room reservations remain readable without recalculating historical rates.
- Keep meal pricing in a shared pure helper and enforce it on booking insertion; preserve meal price/quantity snapshots so historical bills do not change with room settings.
