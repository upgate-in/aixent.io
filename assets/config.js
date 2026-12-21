/* Site settings. Change these, push to main, and the site picks them up on its next deploy. */
window.AIXENT_CONFIG = {
  // Every lead, demo request, chat transcript and visitor session report is emailed here.
  leadEmail: 'upgate.in@gmail.com',

  // Where the site posts leads. FormSubmit (formsubmit.co) forwards each post to leadEmail.
  // The very first post sends an activation email to leadEmail; click its link once.
  // After activating, FormSubmit also gives you a random alias. Put it in place of the
  // address below to keep the email address out of the page source.
  formEndpoint: 'https://formsubmit.co/ajax/upgate.in@gmail.com',

  // Address shown to visitors in "email us" links and fallbacks.
  contactEmail: 'upgate.in@gmail.com',

  // Visitor session reports, sent when a visitor leaves the page:
  //   'engaged' - only visitors who used a demo, chatted, or stayed a while (recommended)
  //   'all'     - every visit (can mean a lot of email)
  //   'off'     - none; leads and demo requests are still sent
  sessionReports: 'engaged',
  engagedSeconds: 60,

  // Help chat (bottom-right)
  chatName: 'Aixent Assistant',
  chatGreetDelaySeconds: 12,

  // Accounts (Log in / Create account, and the dashboard at /app).
  //   provider 'local'    - accounts live in the visitor's browser. Works with no setup; every sign-up is still
  //                         emailed to leadEmail. A visitor who switches device creates a new workspace.
  //   provider 'supabase' - real accounts that work on any device. Create a free project at supabase.com, then
  //                         paste Project URL and the anon public key (Project Settings → API) below.
  //                         Set googleSignIn: true after enabling Google under Authentication → Providers.
  auth: {
    provider: 'local',
    supabaseUrl: '',
    supabaseAnonKey: '',
    googleSignIn: false
  },

  // Ask visitors to create a free account before they use the interactive demos (Talk to Aira, support chat,
  // WhatsApp, outreach). The voice samples and the sample call always stay open. Set false to open everything.
  gateDemos: true,

  // Buying a plan from the dashboard. Paste a payment link per plan (Razorpay, Stripe, Cashfree, PayU...) and the
  // "Subscribe" button opens it. Left empty, the button sends a purchase request to leadEmail and the team follows up.
  paymentLinks: {
    Starter: '',
    Growth: ''
  },

  // Booking a call with an expert from the dashboard. Paste a Calendly / Cal.com / Google booking-page link to
  // show it; left empty, visitors pick a preferred time and it is emailed to leadEmail.
  bookingUrl: ''
};
