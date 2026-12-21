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
  chatGreetDelaySeconds: 12
};
