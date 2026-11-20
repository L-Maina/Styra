# Styra v2: complete product experience spec (from the user, 2026-11-20)

Mandatory, alongside blueprint.md and design-language.md. Pasted by the user verbatim; image captions from
reference sites are kept as they came. Every item is tracked in `inventory.md`.

what about the passwords stuff....the login pages stuff the chat's stuff all that don't miss out on anything
Absolutely. We need to cover the entire Styra application, not just the homepage, service cards and booking screens.
The authentication system, passwords, messaging, notifications, account settings, provider tools, payments and all the little interactions are just as important as the main marketplace.
In fact, these are the areas where a product either feels professionally engineered or unfinished.
I'd introduce a complete product-wide UI/UX specification for Claude. It should audit every existing route, modal, form, drawer, dropdown, screen and interaction before changing anything.
STYRA — Complete product experience
1. Authentication and account security
Sign Up & Login Screens | Mobile App UI Concept by Nyl A. on Dribbble
Verification UI designs, themes, templates and downloadable graphic elements on Dribbble
FourLeaf Federal Credit Union - Mobile app at a glance
This needs more attention than simply making a login form look good.
Login
Email or phone number authentication, according to existing functionality.
Password visibility toggle.
Remember-me functionality where supported.
Forgot password.
Clear validation messages.
Loading feedback on submission.
Success and error states.
Prevent accidental multiple submissions.
Clear account switching where applicable.
Registration
Customer and professional registration flows.
Clear distinction between account types.
Full name, email, phone number and password fields as required.
Country code selection.
Terms and privacy acceptance.
Email or phone verification.
Password confirmation only if required by the existing authentication design.
Guided onboarding after registration.
Password management
Password strength indicator.
Clear password requirements.
Show/hide password.
Secure password recommendations.
Prevent commonly compromised or weak passwords where supported.
Current password verification when changing an existing password.
Forgot-password email or SMS flow.
Password reset confirmation.
Expired and invalid reset-link states.
Session management and logout from other devices where supported.
Important security detail: Never reveal whether an arbitrary email or phone number has an account during password recovery. Use neutral confirmation messages.
2. Messaging and chat
Ui chat
Luxury Lifestyle Management Service | Quintessentially
Chat App UI by Ronas IT | UI/UX Team on Dribbble
Styra's messaging experience should feel like a proper modern messaging application.
Features to cover:
Customer-to-provider conversations.
Conversation list.
Profile pictures and names.
Online and last-seen status, respecting privacy settings.
Message timestamps.
Sent, delivered and read indicators where supported.
Typing indicators.
Image attachments.
Booking references inside conversations.
Unread message counts.
Push notifications.
Message search.
Conversation archiving.
Report and block functionality.
Empty conversations state.
Failed message and retry states.
Image loading placeholders.
Message pagination.
I'd also introduce contextual booking cards within conversations, so customers and professionals can refer to the actual appointment without searching through messages.
3. Notifications and activity centre
Notification Center UI – Clean, Organized & Actionable Updates by Mateen Haider on Dribbble
Doctor appointment app by Nizam on Dribbble
Mobile notifications by Irina Emelyanova on Dribbble
Notifications should be organised and useful.
Cover:
Booking requests.
Booking confirmations.
Appointment reminders.
Booking cancellations.
Rescheduling requests.
Payment confirmations.
Refund updates.
New messages.
Provider approval and verification.
Reviews and ratings.
Promotional notifications.
Include unread indicators, read-all functionality, notification preferences and deep links to the relevant booking or conversation.
4. Booking management and appointment lifecycle
Appointment Booking App UI/UX – Calendar & Scheduler by  Alamin Hasan on Dribbble
Acuity scheduling vs. Zoho Bookings: Features, pricing & more
What is Booksy and How it Works?
This is the heart of Styra's marketplace.
Customer side
Upcoming appointments.
Past appointments.
Pending booking requests.
Confirmed bookings.
Rescheduling.
Cancellation.
Booking details.
Provider contact.
Appointment reminders.
Booking history.
Rebooking a previous service.
No-show and cancellation policies.
Professional side
Incoming booking requests.
Accept and decline.
Appointment calendar.
Available and unavailable time slots.
Working hours.
Breaks and blocked dates.
Rescheduling.
Appointment completion.
Cancellation management.
Customer details relevant to the appointment.
Visual details
Use an interactive calendar, clear status indicators, appointment timelines and animated booking confirmations.
Never make the customer wonder whether their booking actually went through.
5. Payments, checkout and refunds
Apple Website designs, themes, templates and downloadable graphic elements on Dribbble
Payment Success State UI – Clear, Reassuring & Clean :: Behance
OVO UI/UX Case Study. Introduction | by Muhammad Firdaus Syahrul Huda | Medium
This needs to be particularly polished because customers are trusting the platform with money.
Include:
Booking price breakdown.
Service price.
Applicable platform fees.
Discounts and promotional codes.
Payment method selection.
Secure payment processing.
Payment pending state.
Payment success and failure.
Retry payment.
Refund status.
Transaction history.
Digital receipts.
Provider earnings.
Payout status.
Provider package or subscription payments, where applicable.
For the Kenyan market, make sure the experience properly accommodates the supported payment methods, including M-Pesa where integrated.
Use real transaction states from the backend. Never display a successful payment animation before the payment provider confirms success.
6. Customer profiles and account management
Profile & Account UI from Airbnb iOS App | App design profile, Interactive web design, Mobile app design inspiration
The customer account should include:
Profile picture.
Personal information.
Email and phone management.
Saved addresses.
Preferred location.
Favourite professionals.
Saved services.
Booking history.
Payment methods.
Reviews written.
Notification preferences.
Privacy settings.
Security settings.
Account deletion.
Logout.
Use intuitive settings sections rather than one excessively long page.
7. Professional/provider experience
AesthetIQ Insight | Beauty Business Analytics & Management
Hair Stylist Profile & Booking UI by Mojtaba Zeinvand on Dribbble
What is Booksy and How it Works?
This deserves its own design treatment.
A professional should have a proper business management environment.
Provider onboarding
Personal information.
Business information.
Service categories.
Professional portfolio.
Location and service radius.
Home-visit availability.
Working hours.
Verification documents.
Approval status.
Package selection and payment where required.
Provider dashboard
Today's appointments.
Upcoming bookings.
Revenue and earnings.
Booking requests.
Performance statistics.
Customer reviews.
Profile views.
Service popularity.
Availability overview.
Service management
Add and edit services.
Service descriptions.
Pricing.
Duration.
Service photographs.
Service categories.
Add-ons.
Availability.
Active and inactive services.
Portfolio management
Upload photographs.
Reorder portfolio images.
Edit descriptions.
Preview public profile.
Remove outdated work.
The provider should be able to manage their business without needing to contact platform administration for routine tasks.
8. Reviews, ratings and trust
Beauty Service App UI by Ofspace UX/UI on Dribbble
Free Personal Website for Beauty Professionals | Glambook
TopProz App — Hire Trusted Home Service Pros
Cover:
Customer reviews.
Star ratings.
Written feedback.
Review submission.
Review editing if permitted.
Provider responses.
Verified booking indicators.
Report inappropriate reviews.
Review moderation.
Provider verification.
Business verification.
I'd introduce a tasteful Styra verification mark, but only award it when the actual verification requirements have been satisfied.
9. Search, filters and discovery
Beuty mobile app / map / filter by Danil Efremov UX/UI on Dribbble
This area needs to feel exceptionally smooth.
Include:
Global service search.
Search suggestions.
Recent searches.
Popular searches.
Category filters.
Price range.
Distance.
Ratings.
Availability.
Service type.
Gender preference filters only where relevant and appropriately implemented.
Home service versus in-store.
Sorting.
Clear-all filters.
Map and list synchronisation.
No-results suggestions.
Make filtering responsive, with clear active filter chips and a proper filter bottom sheet on mobile.
10. Customer support, help and safety
Exp//05 - AI Help Centre by Rizky Dyan Pratama on Dribbble
Don't overlook the less frequently visited pages.
Help centre.
Frequently asked questions.
Contact support.
Support conversations.
Report a professional.
Report a customer.
Safety guidelines.
Booking disputes.
Payment disputes.
Refund requests.
Terms and conditions.
Privacy policy.
Community guidelines.
About Styra.
These pages should feel like part of the same product, not forgotten pages from an older template.
11. Platform administration
Admin Dashboard for Marketplace by Cleveroad on Dribbble
The administration environment also needs a complete overhaul.
Include:
Customer management.
Provider management.
Provider verification.
Business approvals.
Booking management.
Payment monitoring.
Refund management.
Commission management.
Provider packages.
Promotional listings.
Advertising management.
Reviews and moderation.
Disputes.
Reports and analytics.
Platform settings.
Roles and permissions.
Audit logs.
Support management.
Keep it information-dense but organised. Admin users need efficiency more than decorative effects.
12. The little things Claude must not forget
These are the details that often get missed when redesigning a large application.
Area
Details to cover
Forms
Validation, required fields, errors, success
Passwords
Visibility, strength, recovery, reset
Modals
Confirmations, cancellation, deletion
Dropdowns
Searchable, keyboard accessible, smooth
Bottom sheets
Mobile-friendly filters and actions
Toasts
Success, warning, error, information
Skeletons
Loading states for every major section
Empty states
Helpful next actions, not just blank screens
Offline
Connection lost, retry, cached information
Uploads
Progress, preview, file errors
Images
Lazy loading, placeholders, broken-image fallback
Navigation
Active states, back buttons, breadcrumbs
Security
Session expiry, unauthorized access
Accessibility
Keyboard, screen readers, contrast
Responsiveness
Mobile, tablet and desktop
Localization
Country codes, currency, dates and time zones
Special interactions
I would also make Claude review:
Double-tapping booking buttons.
Expired sessions during checkout.
Payment succeeding but the confirmation page failing to load.
A provider becoming unavailable while a customer is booking.
A customer cancelling while the provider is accepting.
Failed message delivery.
Interrupted image uploads.
Duplicate booking prevention.
Invalid verification codes.
Password reset links that have expired.
Network interruptions during form submission.
These aren't just edge cases. They're part of a reliable product experience.
13. Add this to the Claude master redesign prompt
This is the additional section I'd append to the previous Styra brief. It makes the scope explicit so Claude doesn't redesign only the visually obvious screens.
ADDITIONAL REQUIREMENT: COMPLETE APPLICATION-WIDE REDESIGN
You must redesign the ENTIRE Styra application, not just the homepage, discovery page or booking interface.
Conduct a complete audit of every existing route, page, modal, drawer, form, component and interaction.
Do not overlook secondary screens or less frequently used functionality.
AUTHENTICATION AND SECURITY
Redesign:
Login.
Customer registration.
Professional registration.
Password visibility.
Password strength.
Password recovery.
Password reset.
Email and phone verification.
OTP entry and autofill.
Session expiration.
Account switching.
Logout.
Security settings.
Provide proper loading, success, error, invalid-input and expired-link states.
Preserve secure authentication practices. Never expose passwords, authentication tokens or sensitive information.
MESSAGING AND CHAT
Redesign the complete messaging experience.
Include:
Conversation list.
Chat interface.
Message bubbles.
Typing indicators.
Read and delivery indicators where supported.
Image attachments.
Upload progress.
Message retry.
Unread counts.
Conversation search.
Booking references.
Provider and customer profile previews.
Notifications.
Empty conversations.
Failed messages.
Block and report actions.
The chat must feel like a polished modern messaging application.
NOTIFICATIONS
Create a complete notification experience covering:
Booking requests.
Booking confirmations.
Reminders.
Cancellations.
Rescheduling.
Payments.
Refunds.
Messages.
Reviews.
Account verification.
Provider approvals.
Promotions.
Implement notification preferences, read/unread states and navigation to the relevant activity.
BOOKINGS
Completely redesign customer and provider booking management.
Include:
Appointment selection.
Calendar.
Available time slots.
Booking requests.
Accepting and declining.
Confirmations.
Rescheduling.
Cancellations.
Booking history.
Appointment reminders.
Completion.
Rebooking.
Prevent duplicate bookings and preserve backend availability rules.
PAYMENTS
Redesign:
Checkout.
Price breakdown.
Payment method selection.
Payment processing.
Success and failure.
Retry.
Refunds.
Transaction history.
Receipts.
Provider earnings.
Payouts.
Provider packages and subscriptions.
Never display payment success before receiving actual payment confirmation.
CUSTOMER ACCOUNTS
Redesign:
Customer profiles.
Personal information.
Saved addresses.
Favourite professionals.
Saved services.
Payment methods.
Booking history.
Reviews.
Privacy.
Notifications.
Security.
Account deletion.
PROFESSIONAL ACCOUNTS
Redesign:
Provider onboarding.
Verification.
Business profiles.
Service management.
Pricing.
Portfolios.
Working hours.
Availability.
Booking management.
Earnings.
Payouts.
Reviews.
Performance analytics.
Package payments.
SEARCH AND DISCOVERY
Redesign:
Global search.
Search suggestions.
Category browsing.
Service filters.
Price filters.
Distance filters.
Ratings.
Availability.
Map discovery.
List and map synchronisation.
Provider profiles.
Service details.
Favourites.
CUSTOMER SUPPORT AND SAFETY
Redesign:
Help centre.
FAQs.
Support contact.
Support tickets.
Reporting.
Disputes.
Safety information.
Refund requests.
Terms.
Privacy policy.
ADMINISTRATION
Redesign all administrative interfaces, including:
User management.
Provider verification.
Institution/business approvals where applicable.
Bookings.
Payments.
Refunds.
Commissions.
Provider subscriptions.
Promotions.
Advertising.
Reviews.
Disputes.
Analytics.
Audit logs.
Platform configuration.
Permissions.
GLOBAL UI COMPONENTS
Create a consistent system for:
Buttons.
Inputs.
Search bars.
Dropdowns.
Date pickers.
Calendars.
Cards.
Drawers.
Modals.
Bottom sheets.
Tabs.
Navigation.
Toast notifications.
Tooltips.
Progress indicators.
Skeleton loaders.
Empty states.
Error states.
Confirmation dialogs.
DESIGN AND MOTION
Apply the established Styra brand identity and UI polish standard across every interface.
Use consistent typography, spacing, icons, responsive layouts and animation rules.
Use motion to communicate state changes, navigation, selection and feedback.
Avoid unnecessary decoration and excessive animation.
EDGE CASES AND RELIABILITY
Audit the complete application for:
Network interruptions.
Invalid forms.
Expired sessions.
Duplicate submissions.
Failed payments.
Interrupted uploads.
Unavailable providers.
Expired verification codes.
Failed messages.
Empty datasets.
Permission errors.
Booking conflicts.
Unexpected server errors.
Every important state must have a useful and understandable interface.
NON-NEGOTIABLE IMPLEMENTATION REQUIREMENTS
Inspect the entire repository before making changes.
Identify every existing route and feature.
Preserve all existing business logic.
Preserve database structures and API contracts unless an explicitly justified change is necessary.
Do not replace working integrations with mock data.
Do not create non-functional buttons or placeholder interactions.
Do not silently remove existing functionality.
Maintain responsive desktop, tablet and mobile experiences.
Test all critical customer and provider workflows.
Update the GitHub repository with organised checkpoints.
Before declaring the redesign complete, produce a feature audit showing every existing screen, its redesign status, functionality status and testing status.
The objective is a complete, production-quality Styra experience, not a collection of redesigned screenshots.
14. My recommended order of execution
Don't ask Claude to change 50 screens simultaneously. Have it work in controlled phases.
Brand identity and design system
Logo, wordmark, typography, design tokens, icon system, themes and motion standards.
Customer-facing experience
Landing page, discovery, search, maps, services, professional profiles and booking.
Authentication and accounts
Login, registration, passwords, OTP, customer profiles and account settings.
Communication
Messaging, notifications, support and activity centre.
Provider ecosystem
Onboarding, business profiles, portfolios, services, availability and dashboards.
Commerce
Checkout, payments, commissions, refunds, subscriptions and payouts.
Administration
Admin dashboard, moderation, analytics, approvals and platform management.
Final quality assurance
Responsive testing, accessibility, security, performance, animations and regression testing.
One final thing I'd insist on: Claude should create a route-by-route inventory before starting. That way, it cannot conveniently forget the password reset page, chat attachment modal, provider payout screen or some obscure settings page.
The end goal is that every single touchpoint feels like it belongs to the same premium product.
Styra shouldn't just look beautiful when someone opens it. It should still feel beautifully designed when they're resetting a password, cancelling a booking, sending a message or resolving a payment problem.
That's what makes a product feel genuinely premium.
the animated feedback for actions eg succesfull sign in ....all those
YES! This is the micro-interaction layer Styra needs. Every time someone does something, the application should respond visually. Not just display a boring green toast saying "Success".
Think of the feeling when you use a really polished Apple application: actions feel acknowledged, transitions feel natural, and even small interactions feel satisfying.
I'd establish a complete Styra Animated Feedback System.
1. Authentication animations
Glassmorphism Login Page UI by TheKoswog on Dribbble
Successful sign in
Button changes into a loading indicator.
Button transitions into a success state.
Animated checkmark appears.
Brief welcome message.
Dashboard smoothly enters.
password strength checker by harish Gunasegaran on Dribbble
Password creation
Strength meter animates as the password changes.
Requirements activate individually.
Secure password suggestions appear.
Success feedback when requirements are met.
OTP Verification Healthcare Projects :: Photos, videos, logos, illustrations and branding :: Behance
OTP verification
Characters animate into individual fields.
Automatically advance between fields.
Autofill supported verification codes.
Successful verification triggers an animated confirmation.
Slik endrer du ditt personlige passord i BankID-appen
Password reset
Animated submission.
Confirmation checkmark.
Clear next action to return to login.
2. Booking and marketplace feedback
These are especially important because they're the interactions customers will experience frequently.
Favorite Button Animation by Marius for TeleSoftas on Dribbble
Favourite a professional
Heart fills smoothly, scales slightly and gives immediate feedback. Removing a favourite reverses the animation.
Our Work | Devscale Lab | Devscale Lab
Successful booking
Animated confirmation, booking reference, provider details and appointment date. A satisfying transition to booking details.
Mobile Date Picker by Dima Lysenko on Dribbble
Date and time selection
Selected date highlights smoothly. Time slots animate into their selected state. Price and duration update gracefully.
Fashion E-Commerce Mobile App UI Design by Habibur Rahman | UI/UX & Brand Designer on Dribbble
Successful payment
Payment processing indicator transitions into a confirmed state only after the payment gateway confirms it.
3. Messaging and notifications
Action
Animated feedback
Send message
Message slides into conversation
Message delivered
Delivery indicator transitions
Message read
Read indicator updates
Typing
Three animated typing dots
Upload image
Progress ring and thumbnail reveal
New message
Subtle conversation highlight
Notification received
Badge count animates
Mark as read
Unread indicator disappears smoothly
Delete conversation
Confirmation followed by removal
Copy message
Small copied confirmation
4. Provider actions
Professionals should get the same attention to detail.
Accept booking → animated acceptance confirmation.
Decline booking → contextual confirmation.
Mark appointment complete → completion animation.
Update availability → animated toggle.
Publish service → success confirmation.
Upload portfolio image → upload progress and image reveal.
Save profile → subtle saved indicator.
Receive booking → notification with booking details.
Request payout → processing state followed by confirmed or failed status.
Complete verification → verified mark animates into place.
5. Form and button feedback
These small details should be consistent everywhere.
Example interaction states
INTERACTIVE BUTTON DEMO
Illustrative interaction. The actual product must use real authentication results.
Other feedback patterns
Invalid email
Inline error
Saved successfully
Confirmation
Network disconnected
Warning
Action processing
Loading
6. The animation rules
I'd standardise these across Styra:
Animation
Timing / behaviour
Button press
Scale to 0.97
Small icon feedback
150–220 ms
Dropdown
150–250 ms
Success confirmation
250–450 ms
Toast appearance
200–300 ms
Modal entrance
250–350 ms
Page transition
250–400 ms
List staggering
30 ms
Popover
Scale from 0.95
Exit transitions
About 20% faster than entrance
Use ease-in-out for ordinary transitions, and spring physics for interactions that genuinely involve physical movement.
Don't make every success animation a confetti explosion. Styra should have restraint.
7. Master instruction for Claude
STYRA — COMPLETE ANIMATED FEEDBACK AND MICRO-INTERACTION SYSTEM
Implement a comprehensive, reusable animated feedback system across the entire Styra application.
Every meaningful user action must receive immediate, appropriate visual feedback.
The goal is to make Styra feel responsive, polished, intuitive and satisfying to interact with.
1. AUTHENTICATION FEEDBACK
Implement animated states for:
Successful login.
Failed login.
Registration.
Password creation.
Password strength changes.
Password visibility.
Password recovery.
Password reset.
OTP input.
OTP autofill.
OTP verification.
Invalid verification codes.
Expired verification codes.
Session expiration.
Logout.
Successful authentication should transition from the loading state into an elegant confirmation before navigating to the destination.
Failed authentication should provide clear inline feedback without unnecessarily shaking or disrupting the entire screen.
2. BOOKING FEEDBACK
Implement animations for:
Service selection.
Provider selection.
Favourites.
Date selection.
Time selection.
Booking submission.
Booking confirmation.
Booking cancellation.
Rescheduling.
Booking acceptance.
Booking rejection.
Appointment completion.
Ensure the interface always reflects the actual booking state returned by the backend.
3. PAYMENT FEEDBACK
Implement:
Payment processing.
Payment success.
Payment failure.
Payment retry.
Refund processing.
Refund confirmation.
Payout requests.
Payout completion.
Never show successful payment feedback before receiving confirmed payment status.
Prevent duplicate submissions while a payment is processing.
4. MESSAGING FEEDBACK
Implement:
Message sending.
Message delivery.
Read receipts.
Typing indicators.
Image uploads.
Upload progress.
Failed message retry.
New conversation.
Unread message counts.
Message deletion.
Message copying.
Use subtle, consistent animations that do not interfere with reading or scrolling.
5. PROVIDER FEEDBACK
Implement:
Service creation and publication.
Profile saving.
Portfolio uploads.
Booking acceptance and rejection.
Availability changes.
Appointment completion.
Verification progress.
Verification success.
Earnings updates.
Payout status.
6. GENERAL INTERACTION FEEDBACK
Create consistent visual responses for:
Buttons.
Toggle switches.
Checkboxes.
Radio buttons.
Dropdowns.
Tabs.
Filters.
Search.
Forms.
Modals.
Drawers.
Bottom sheets.
Uploads.
Notifications.
Toasts.
Navigation.
Expandable sections.
7. MOTION QUALITY
Use:
Smooth ease-in-out transitions.
Scale 0.97 for button presses.
150–250ms dropdown transitions.
30ms list staggering.
Popovers entering from their trigger.
Scale 0.95 for popover entrances.
Shorter exit transitions.
Subtle confirmation pulses.
Crossfading icons with scale and blur.
Shared-element transitions where useful.
Natural drag resistance.
Use springs selectively for physical interactions.
Respect reduced-motion preferences.
8. FEEDBACK DESIGN PRINCIPLES
Every feedback animation must have a purpose.
Distinguish between:
Success.
Failure.
Warning.
Information.
Loading.
Processing.
Disabled.
Pending.
Do not communicate critical information using animation or colour alone.
Use clear text alongside visual feedback.
Avoid excessive confetti, bouncing, shaking and unnecessary decorative motion.
Prevent animation-related layout shifts.
9. TECHNICAL IMPLEMENTATION
Build reusable animation components and shared interaction patterns.
Use the existing frontend architecture and appropriate motion libraries.
Do not duplicate animation logic across individual pages.
Connect feedback to actual backend responses and application state.
Never simulate successful operations that have failed.
Test animations on desktop and mobile, including iOS Safari.
The final experience must make every important action feel acknowledged, every state understandable and every transition intentional.
Do not leave any major interaction without appropriate feedback.
