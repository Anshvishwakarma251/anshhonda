# Save service-booking customers

When a customer submits a service booking, automatically create or update their customer record so staff and the owner can find it in Customers. Match existing records by normalized phone number, preserve prior notes, and add the bike, registration, requested date, and complaint from the booking. Show the saved service details in the Customers list.

## Technical details
- Add a database trigger on new service bookings; run its limited customer-record write as a security-definer function, since customer booking accounts cannot write staff-only customer records directly.
- Update the existing Customers list to display saved notes. Add no new customer-facing booking fields.
- Record this data-flow rule in the project guidance and verify the resulting migration and preview build.
