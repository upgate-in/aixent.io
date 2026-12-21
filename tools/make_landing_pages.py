#!/usr/bin/env python3
"""One-off generator for the product and industry landing pages in tools/pages/.

Each page shares one layout (hero with a live-looking conversation, features, use cases + steps,
FAQ, call to action) and has its own copy. Edit the PAGES data below and re-run:

  python3 tools/make_landing_pages.py && python3 tools/build.py

or edit the generated tools/pages/<slug>.html directly (then don't re-run this script).
"""
import html, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
E = html.escape

STEPS = [('Discovery call', '30 minutes on your workflows, customers, tone and what the agent must handle.'),
         ('We build it', 'Our team writes the prompts, connects your CRM, calendar or WhatsApp and tests the edge cases.'),
         ('You approve', 'Try the agent in staging, request changes, approve. Most go live within 5 days of the first call.'),
         ('We manage it', 'Monthly reviews, prompt tuning and new flows as your business changes. You get reports, not headaches.')]

ALL = [('ai-voice-agent', 'AI voice agents'), ('ai-chat-agent', 'Chat agents'), ('whatsapp-ai-agent', 'WhatsApp agents'), ('ai-sales-outreach', 'Sales outreach'),
       ('real-estate-ai-agent', 'Real estate'), ('healthcare-ai-agent', 'Clinics & healthcare'), ('education-ai-agent', 'Education'),
       ('ecommerce-ai-agent', 'E-commerce & D2C'), ('finance-ai-agent', 'Financial services'), ('pricing', 'Pricing'), ('what-is-an-ai-voice-agent', 'Guide: what is an AI voice agent?'),
       ('ai-voice-agent-cost-india', 'Guide: AI voice agent cost in India'), ('ai-voice-agent-vs-ivr-vs-call-center', 'Guide: AI agent vs IVR vs call center')]

PAGES = [
  dict(slug='ai-voice-agent', parent='', crumb='AI voice agents', service='AI voice agent',
       title='AI Voice Agent for Business Calls in India | Aixent',
       desc='AI voice agents that answer and make calls 24/7 in English, Hindi and Hinglish, qualify leads and book appointments. Fully managed, live in 5 days.',
       eyebrow='// ai voice agents', h1='AI voice agents that <span class="grad">answer every call.</span>',
       lead='Aixent voice agents pick up every inbound call, call new leads back, qualify them and book the meeting, in natural English, Hindi or Hinglish. We build, launch and manage them for you.',
       points=['Inbound + outbound', 'English, Hindi, Hinglish', 'Live in about 5 days'],
       chan='📞 Inbound call · Aira', convo=[('me', 'CALLER', 'Hi, is the 3BHK in Sector 62 still available?'), ('ai', 'AIRA', 'Yes, two units are left, starting at ₹1.1 crore. Are you buying for yourself or investing?'), ('me', 'CALLER', 'For myself. Can I see it on Sunday?'), ('ai', 'AIRA', 'Sunday at 3 PM is open. Shall I book it in your name?'), ('sys', '', '✓ Site visit booked · details sent to your CRM')],
       feat_h='Everything a great receptionist does. Around the clock.',
       feats=[('🌙', 'Answers 24/7', 'Every inbound call is picked up on the first ring, nights, weekends and holidays included.'),
              ('🗣️', 'Natural speech', 'Callers talk normally in English, Hindi or Hinglish. No press-1 menus, and it follows when they switch language.'),
              ('🎯', 'Qualifies every lead', 'Asks your qualifying questions (budget, timeline, need) and records the answers.'),
              ('📅', 'Books meetings', 'Schedules visits, demos and appointments straight into Google Calendar or Calendly.'),
              ('🙋', 'Warm hand-off', 'Transfers complex or sensitive calls to your team, with the conversation so far attached.'),
              ('📝', 'Transcripts and summaries', 'A full transcript after every call, so nothing a customer said is lost.')],
       uses_h='What teams use voice agents for', uses=['Answering inbound enquiries from ads, portals and your website', 'Calling new leads back while they are still interested', 'Confirming appointments and orders, and sending reminders', 'After-hours and overflow reception when your lines are busy', 'Re-engaging old leads and following up on quotes'],
       quote=('We were missing 30% of calls after hours. Aixent\'s voice agent booked 12 site visits in the first week alone. Setup was done in 4 days.', 'Rohit Sharma', 'MD, Prestige Realty · Delhi NCR'),
       faqs=[('How natural does the agent sound?', 'Very natural. You can hear our voices on the <a href="./#agents">homepage</a> and in the <a href="./#demo">sample call</a>. Choose from 12 voices across English, Hindi and Hinglish; Growth and Scale plans add custom voices and personas.'),
             ('Can the voice agent make outbound calls?', 'Yes. Voice agents handle inbound and outbound calls round the clock: calling new leads back, confirming appointments, sending reminders and following up.'),
             ('What happens when the agent can\'t answer something?', 'It hands the call to your team with the conversation so far attached, or takes a message and promises a call-back, whichever you prefer.'),
             ('How much does an AI voice agent cost?', 'Starter is ₹15,000 a month for 1 agent and 500 conversations; Growth is ₹35,000 a month for up to 3 agents and 2,000 conversations. Setup and management are included. <a href="pricing">See pricing</a>.')],
       related=['real-estate-ai-agent', 'healthcare-ai-agent', 'what-is-an-ai-voice-agent', 'pricing']),

  dict(slug='ai-chat-agent', parent='', crumb='Chat agents', service='AI chat agent',
       title='AI Chat Agent for Customer Support on Your Website | Aixent',
       desc='A support chat agent trained on your docs and policies that resolves routine questions on your website or app and hands the rest to your team.',
       eyebrow='// ai chat agents', h1='A support chat agent that <span class="grad">actually resolves tickets.</span>',
       lead='Aixent chat agents learn your docs, FAQs and policies, answer customers instantly on your website or app, and pass anything tricky to your team with the full conversation.',
       points=['Trained on your docs', 'One line to embed', 'Smart escalation'],
       chan='💬 Website chat · Zara', convo=[('me', 'CUSTOMER', 'My order hasn\'t arrived. It was due yesterday.'), ('ai', 'ZARA', 'Sorry about that! Order #4821 is with the courier and out for delivery today, before 7 PM.'), ('me', 'CUSTOMER', 'Can I change the address to my office?'), ('ai', 'ZARA', 'Done. It will now go to your office address. Anything else?'), ('sys', '', '✓ Resolved in 1 minute · no ticket created')],
       feat_h='The routine, handled. Your team, freed up.',
       feats=[('📚', 'Learns your knowledge', 'Trained on your PDFs, help-centre pages, URLs and policies, and kept up to date.'),
              ('⚡', 'Instant answers', 'Customers get a correct answer in seconds, at any hour, instead of waiting in a queue.'),
              ('🧩', 'One line to embed', 'Add it to your website or app with a single line of code. We handle the setup.'),
              ('🙋', 'Smart escalation', 'Hands over to a person when needed, with the full chat, so nobody repeats themselves.'),
              ('🔌', 'Connects to your helpdesk', 'Works with HubSpot, Zoho and Freshdesk to look things up and log every conversation.'),
              ('🗣️', 'Speaks your customers\' language', 'English, Hindi and Hinglish, matched to how each customer writes.')],
       uses_h='What chat agents resolve', uses=['Order status, delivery and tracking questions', 'Returns, refunds and exchanges', 'Product, pricing and policy questions', 'Booking and rescheduling', 'Capturing leads and qualifying them before sales picks up'],
       quote=('The chat agent now resolves 78% of support tickets automatically. Our CSAT went up, costs went down. Genuinely shocked at how fast it was.', 'Ananya Patel', 'COO, NovaMart · Mumbai'),
       faqs=[('What does the chat agent learn from?', 'Your PDFs, website and help-centre pages, FAQs and policies. Our team sets up the knowledge base and keeps tuning it every month.'),
             ('How do customers reach a person?', 'Whenever they ask, or when the agent detects it needs help, it hands over to your team with the conversation so far, so customers never repeat themselves.'),
             ('Does it work on WhatsApp too?', 'Yes. The same agent can run on your website, in your app and on WhatsApp. See <a href="whatsapp-ai-agent">WhatsApp agents</a>.'),
             ('Can I try it first?', 'Yes. <a href="signup">Create a free workspace</a> to try the support chat demo, then book a demo built around your own docs.')],
       related=['whatsapp-ai-agent', 'ecommerce-ai-agent', 'ai-voice-agent', 'pricing']),

  dict(slug='whatsapp-ai-agent', parent='', crumb='WhatsApp agents', service='WhatsApp AI agent',
       title='WhatsApp AI Agent for Business (Official API) | Aixent',
       desc='An AI agent on the official WhatsApp Business API for orders, delivery updates, FAQs and lead capture, in English, Hindi and Hinglish. Fully managed.',
       eyebrow='// whatsapp ai agents', h1='Your best agent, <span class="grad">on WhatsApp.</span>',
       lead='Your customers already message you on WhatsApp. An Aixent agent answers them instantly, updates orders, captures leads and hands over to your team, on the official WhatsApp Business API.',
       points=['Official Business API', 'Hindi, English, Hinglish', 'No app download'],
       chan='📱 WhatsApp · Kiran', convo=[('me', 'CUSTOMER', 'Mera order kab aayega?'), ('ai', 'KIRAN', 'Aapka order #5132 kal shaam 6 baje tak deliver ho jayega. 🚚'), ('me', 'CUSTOMER', 'Can I pay cash on delivery?'), ('ai', 'KIRAN', 'Yes, COD is available for this order. I\'ve noted it for the courier.'), ('sys', '', '✓ Order updated · customer notified')],
       feat_h='Where your customers already are.',
       feats=[('✅', 'Official WhatsApp Business API', 'Runs on the official API, with your business name and verified templates.'),
              ('📦', 'Orders and updates', 'Order status, returns and delivery updates, answered and sent automatically.'),
              ('🧲', 'Lead capture', 'Turns enquiries into qualified leads, with name, need and budget, and sends them to your CRM.'),
              ('🗣️', 'Hindi, English, Hinglish', 'Replies in the language and style each customer uses.'),
              ('🔗', 'Connected to your systems', 'Links to your ops and logistics tools so answers are always current.'),
              ('🙋', 'Hand-off to your team', 'Brings in a person when needed, with the whole chat in front of them.')],
       uses_h='What WhatsApp agents handle', uses=['Order tracking, delivery updates and address changes', 'Cash-on-delivery confirmations', 'Answering enquiries from click-to-WhatsApp ads', 'Appointment booking and reminders', 'Payment and renewal reminders'],
       quote=None,
       faqs=[('Do I need the WhatsApp Business API?', 'Yes, agents run on the official WhatsApp Business API. We help you set it up and get your message templates approved.'),
             ('Can it send messages first, like reminders?', 'Yes, using approved WhatsApp templates for updates and reminders, and natural replies once the customer responds.'),
             ('Which languages does it support?', 'English, Hindi and Hinglish, and regional languages on request.'),
             ('Can it work with my website chat too?', 'Yes. One agent can run on WhatsApp, your website and your app. See <a href="ai-chat-agent">chat agents</a>.')],
       related=['ecommerce-ai-agent', 'ai-chat-agent', 'healthcare-ai-agent', 'pricing']),

  dict(slug='ai-sales-outreach', parent='', crumb='Sales outreach', service='AI sales outreach agent',
       title='AI Sales Outreach Agent: Personalised Sequences That Book Meetings | Aixent',
       desc='An AI outreach agent that writes personalised email and LinkedIn sequences, handles replies and books meetings into your CRM. Managed by Aixent.',
       eyebrow='// ai sales outreach', h1='Outreach that sounds like <span class="grad">your best rep.</span>',
       lead='Your outreach agent writes personalised sequences, follows up on time, handles replies and books meetings, so your sales team spends its day on conversations that close.',
       points=['Personalised at scale', 'Handles replies', 'Books into your CRM'],
       chan='📧 Outreach · Kiran', convo=[('ai', 'DAY 1 · EMAIL', 'Hi Rahul, most D2C brands we talk to spend most support time on "where is my order?"…'), ('me', 'RAHUL', 'Interesting. What would this cost us?'), ('ai', 'KIRAN', 'Plans start at ₹15,000/month, setup included. Would Thursday at 4 PM work for a 15-minute look?'), ('me', 'RAHUL', 'Thursday works.'), ('sys', '', '✓ Meeting booked · added to CRM')],
       feat_h='Cold to warm. Automatically.',
       feats=[('✍️', 'Personalised sequences', 'Email and LinkedIn sequences written for each prospect\'s company, role and industry.'),
              ('💬', 'Handles replies', 'Answers questions, handles objections and reschedules, in your tone.'),
              ('📅', 'Books meetings', 'Puts meetings straight into your calendar and CRM, with the thread attached.'),
              ('🧪', 'A/B tests itself', 'Tests subject lines and messages automatically and keeps what works.'),
              ('🛑', 'Respects opt-outs', 'Stops immediately when someone asks, and never sends again.'),
              ('📈', 'Reported monthly', 'See replies, meetings and pipeline created, reviewed with our team every month.')],
       uses_h='Where outreach agents help', uses=['Outbound prospecting to a defined ideal customer', 'Following up on inbound leads that went quiet', 'Re-engaging past customers and old pipeline', 'Event and webinar follow-ups', 'Nurturing leads until they are ready for a call'],
       quote=None,
       faqs=[('Does it send from my own domain?', 'Your sequences go out under your brand, and our team sets up sending so messages land well. We\'ll go through the details on your onboarding call.'),
             ('Do I approve the messages?', 'Yes. You review and approve the sequences and tone before anything goes out, and can change them any time.'),
             ('How does it handle "not interested"?', 'Politely, and it stops. Opt-outs are respected immediately.'),
             ('Can I try it?', 'Yes. <a href="signup">Create a free workspace</a> and generate a sequence for any prospect in the outreach demo.')],
       related=['ai-voice-agent', 'finance-ai-agent', 'education-ai-agent', 'pricing']),

  dict(slug='real-estate-ai-agent', parent='', crumb='Real estate', service='AI voice agent for real estate',
       title='AI Voice Agent for Real Estate: Qualify Buyers & Book Site Visits | Aixent',
       desc='AI voice and WhatsApp agents for builders and brokers: answer every property enquiry 24/7, qualify buyers and book site visits in English and Hindi.',
       eyebrow='// real estate', h1='Never lose a buyer to <span class="grad">a missed call again.</span>',
       lead='Property enquiries arrive at all hours, from portals, ads and hoardings. Aixent agents answer every one, qualify budget and timeline, and book site visits while your team is out showing homes.',
       points=['Every portal and ad lead', 'Site visits booked 24/7', 'English and Hindi'],
       chan='📞 Inbound call · Aira', convo=[('ai', 'AIRA', 'Thanks for calling Prestige Properties. How can I help?'), ('me', 'CALLER', '2BHK in Sector 62 ke baare mein jaanna tha.'), ('ai', 'AIRA', 'Zaroor! 4 units available hain, ₹68 lakh se shuru. Khud ke liye ya invest karne ke liye?'), ('me', 'CALLER', 'Khud ke liye. Saturday visit ho sakti hai?'), ('sys', '', '✓ Visit booked · Saturday 11 AM')],
       feat_h='Built for how property is sold in India.',
       feats=[('⚡', 'Instant call-backs', 'New leads from portals and ads get a call within moments, while they are still comparing projects.'),
              ('🎯', 'Buyer qualification', 'Budget, configuration, location, timeline and loan needs, captured on every call.'),
              ('📅', 'Site visit booking', 'Offers open slots, books the visit and sends reminders so buyers actually show up.'),
              ('🏗️', 'Project knowledge', 'Answers questions on inventory, pricing, amenities and possession dates from your data.'),
              ('🗣️', 'Hindi and English', 'Handles callers who switch between Hindi and English mid-sentence.'),
              ('🙋', 'Hand-off to sales', 'Hot buyers go straight to your sales team, with everything they said attached.')],
       uses_h='Where real estate teams use Aixent', uses=['Answering enquiries after hours and on weekends', 'Calling back portal and ad leads in minutes', 'Booking and confirming site visits', 'Following up with buyers after a visit', 'Re-engaging old enquiries when a new project launches'],
       quote=('We were missing 30% of calls after hours. Aixent\'s voice agent booked 12 site visits in the first week alone. Setup was done in 4 days.', 'Rohit Sharma', 'MD, Prestige Realty · Delhi NCR'),
       faqs=[('Can the agent answer questions about specific projects?', 'Yes. We load your project details, inventory, pricing and amenities, and keep them updated as things change.'),
             ('Does it work with leads from property portals?', 'Yes. Leads from portals, ads and your website can trigger a call-back, so every buyer hears from you quickly.'),
             ('Can it speak Hindi?', 'Yes, plus English and Hinglish, and it follows callers who switch between them.'),
             ('How fast can we start?', 'Most agents go live within 5 days of the first call. <a href="contact">Book a demo</a> or <a href="signup">try it free</a>.')],
       related=['ai-voice-agent', 'whatsapp-ai-agent', 'ai-voice-agent-cost-india', 'pricing']),

  dict(slug='healthcare-ai-agent', parent='', crumb='Clinics & healthcare', service='AI receptionist for clinics',
       title='AI Receptionist for Clinics & Hospitals: Book Appointments 24/7 | Aixent',
       desc='An AI receptionist for clinics and hospitals that books, moves and confirms appointments by phone and WhatsApp, in English and Hindi, and cuts no-shows.',
       eyebrow='// clinics & healthcare', h1='An AI receptionist that <span class="grad">never puts patients on hold.</span>',
       lead='Patients call to book, move and confirm appointments, often when your front desk is busiest. Aixent agents handle those calls and WhatsApp messages around the clock, and remind patients so they turn up.',
       points=['Appointments 24/7', 'Fewer no-shows', 'English and Hindi'],
       chan='📞 Clinic line · Meera', convo=[('me', 'PATIENT', 'I need an appointment with Dr. Rao this week.'), ('ai', 'MEERA', 'Dr. Rao has Thursday at 11:30 AM or Friday at 5 PM. Which suits you?'), ('me', 'PATIENT', 'Friday 5 PM please.'), ('ai', 'MEERA', 'Booked for Friday at 5 PM. I\'ll send a reminder on WhatsApp the day before.'), ('sys', '', '✓ Appointment booked · reminder scheduled')],
       feat_h='A calmer front desk. Fuller schedules.',
       feats=[('📅', 'Booking and rescheduling', 'Books, moves and cancels appointments based on each doctor\'s availability.'),
              ('🔔', 'Reminders', 'Confirmations and reminders by call or WhatsApp to reduce no-shows.'),
              ('🕘', 'Timings and fees', 'Answers questions on doctors, timings, locations and fees instantly.'),
              ('🗣️', 'English and Hindi', 'Speaks the way your patients do, including Hinglish.'),
              ('🩺', 'Routes clinical questions', 'Agents don\'t give medical advice: they pass clinical questions and emergencies to your staff.'),
              ('📝', 'Every call logged', 'Transcripts and summaries after each call, for your records and follow-up.')],
       uses_h='What clinics automate first', uses=['Appointment booking, rescheduling and cancellations', 'Appointment confirmations and reminders', 'Doctor availability, timings and fee questions', 'Lab and diagnostic booking enquiries', 'Follow-up calls after a visit'],
       quote=None,
       faqs=[('Can the agent work with our appointment system?', 'We connect agents to your calendar or booking tool, so availability is always current. Tell us what you use and we\'ll confirm on a call.'),
             ('Will it give medical advice?', 'No. Agents handle scheduling and general questions, and pass anything clinical to your staff.'),
             ('Can patients use WhatsApp instead of calling?', 'Yes. The same agent can run on your phone line and on WhatsApp. See <a href="whatsapp-ai-agent">WhatsApp agents</a>.'),
             ('How much does it cost?', 'Plans start at ₹15,000 a month with setup included. <a href="pricing">See pricing</a>.')],
       related=['ai-voice-agent', 'whatsapp-ai-agent', 'ai-voice-agent-vs-ivr-vs-call-center', 'pricing']),

  dict(slug='education-ai-agent', parent='', crumb='Education', service='AI agent for admissions',
       title='AI Agent for Admissions & Student Enquiries | Aixent',
       desc='AI voice and WhatsApp agents for schools, colleges and coaching institutes: answer admission and fee enquiries 24/7 and book counselling calls.',
       eyebrow='// education', h1='Answer every admission enquiry, <span class="grad">the moment it comes in.</span>',
       lead='Students and parents enquire in the evening, on weekends and in waves around results and deadlines. Aixent agents answer them instantly, follow up with every lead and book counselling calls.',
       points=['Admissions season ready', 'Parents and students', 'Hindi and English'],
       chan='📱 WhatsApp · Siya', convo=[('me', 'PARENT', 'What are the fees for the JEE batch?'), ('ai', 'SIYA', 'The full-year JEE batch is ₹85,000, with EMI options. Would you like a free counselling call?'), ('me', 'PARENT', 'Yes, tomorrow evening.'), ('ai', 'SIYA', 'Booked for tomorrow at 6 PM. Our counsellor will call you.'), ('sys', '', '✓ Counselling booked · lead sent to CRM')],
       feat_h='More enrolments from the enquiries you already get.',
       feats=[('⚡', 'Instant replies', 'Answers course, batch, fee and eligibility questions as soon as an enquiry arrives.'),
              ('🔁', 'Persistent follow-up', 'Follows up by call and WhatsApp until each lead decides, without nagging.'),
              ('📅', 'Counselling booking', 'Books counselling calls and campus visits into your team\'s calendar.'),
              ('👪', 'Parents and students', 'Adapts its tone for parents and students, in English, Hindi or Hinglish.'),
              ('📈', 'Handles peaks', 'Results day and admission deadlines don\'t overwhelm your team.'),
              ('🧾', 'Clean lead records', 'Every conversation summarised and logged in your CRM.')],
       uses_h='What education teams automate', uses=['Admission and course enquiries', 'Fee, scholarship and EMI questions', 'Booking counselling calls and demo classes', 'Reminders for demo classes, deadlines and fees', 'Re-engaging enquiries from previous sessions'],
       quote=None,
       faqs=[('Can it answer questions about our courses?', 'Yes. We load your courses, batches, fees and policies, and keep them updated each season.'),
             ('Does it work on WhatsApp?', 'Yes, and on calls and your website chat too.'),
             ('Can it handle a surge during admissions?', 'Yes. Agents handle many conversations at once, so peaks don\'t mean missed enquiries.'),
             ('How quickly can we launch?', 'Most agents go live within 5 days of the first call. <a href="contact">Book a demo</a>.')],
       related=['whatsapp-ai-agent', 'ai-sales-outreach', 'ai-voice-agent', 'pricing']),

  dict(slug='ecommerce-ai-agent', parent='', crumb='E-commerce & D2C', service='AI support agent for e-commerce',
       title='AI Support & WhatsApp Agent for E-commerce and D2C Brands | Aixent',
       desc='AI chat, WhatsApp and voice agents for D2C brands: order status, returns, COD confirmation and delivery updates, resolved instantly in Hindi or English.',
       eyebrow='// e-commerce & d2c', h1='Support that scales <span class="grad">with your orders.</span>',
       lead='"Where is my order?", returns and COD questions make up most of the support queue. Aixent agents resolve them instantly on chat, WhatsApp and calls, so your team handles only what needs a person.',
       points=['WISMO on autopilot', 'Returns and refunds', 'COD confirmation'],
       chan='💬 NovaMart support · Zara', convo=[('me', 'CUSTOMER', 'I want to return the blue sneakers.'), ('ai', 'ZARA', 'No problem. Order #4821 is eligible for a free return. Pickup tomorrow between 10 AM and 2 PM?'), ('me', 'CUSTOMER', 'Yes, that works.'), ('ai', 'ZARA', 'Pickup booked. Your refund will be processed once it\'s collected.'), ('sys', '', '✓ Return booked · no ticket needed')],
       feat_h='Fewer tickets. Happier customers.',
       feats=[('📦', 'Order status', 'Live order and delivery status from your systems, in seconds.'),
              ('↩️', 'Returns and refunds', 'Checks eligibility, books pickups and explains refund timelines.'),
              ('💵', 'COD confirmation', 'Confirms cash-on-delivery orders by call or WhatsApp before dispatch.'),
              ('🛒', 'Pre-sales help', 'Answers sizing, product and delivery questions that stop a purchase.'),
              ('📱', 'Chat, WhatsApp, voice', 'One agent across your website, WhatsApp and phone line.'),
              ('🙋', 'Escalates with context', 'Hands tricky cases to your team with the full conversation.')],
       uses_h='What D2C teams automate', uses=['Where-is-my-order and delivery questions', 'Returns, exchanges and refund status', 'COD confirmation before dispatch', 'Address changes and delivery rescheduling', 'Product and sizing questions before purchase'],
       quote=('The chat agent now resolves 78% of support tickets automatically. Our CSAT went up, costs went down. Genuinely shocked at how fast it was.', 'Ananya Patel', 'COO, NovaMart · Mumbai'),
       faqs=[('Does it connect to our store and courier data?', 'We connect agents to your ops and logistics systems so answers are live. Tell us your stack and we\'ll confirm on a call.'),
             ('Can it work on WhatsApp?', 'Yes, on the official WhatsApp Business API. See <a href="whatsapp-ai-agent">WhatsApp agents</a>.'),
             ('What about angry customers?', 'Agents recognise when someone needs a person and hand over with the full conversation.'),
             ('Can I see it in action?', 'Yes. <a href="signup">Create a free workspace</a> to try the support chat and WhatsApp demos for NovaMart, our demo store.')],
       related=['ai-chat-agent', 'whatsapp-ai-agent', 'ai-voice-agent', 'pricing']),

  dict(slug='finance-ai-agent', parent='', crumb='Financial services', service='AI voice agent for financial services',
       title='AI Voice Agent for Lending, Insurance & Fintech | Aixent',
       desc='AI voice and WhatsApp agents for lenders, NBFCs and insurers: qualify leads, chase documents and send payment and renewal reminders in Hindi and English.',
       eyebrow='// financial services', h1='Qualify every lead. <span class="grad">Chase every document.</span>',
       lead='Loan and insurance leads go cold fast, and paperwork stalls deals. Aixent agents call every lead, check eligibility, collect what\'s missing and remind customers about payments and renewals.',
       points=['Lead qualification', 'Document follow-ups', 'Reminders that get answered'],
       chan='📞 Outbound call · Vivek', convo=[('ai', 'VIVEK', 'Hi Neha, this is Vivek, calling about your personal loan enquiry. Is now a good time?'), ('me', 'NEHA', 'Yes, go ahead.'), ('ai', 'VIVEK', 'Great. Are you salaried, and roughly what is your monthly income?'), ('me', 'NEHA', 'Salaried, around ₹80,000.'), ('sys', '', '✓ Eligible · documents requested on WhatsApp')],
       feat_h='Faster pipelines. Fewer stalled files.',
       feats=[('🎯', 'Lead qualification', 'Checks basic eligibility on every lead and routes the good ones to your team.'),
              ('📄', 'Document collection', 'Reminds customers what\'s missing and follows up until the file is complete.'),
              ('🔔', 'Payment and renewal reminders', 'Polite, timely reminders by call and WhatsApp.'),
              ('🗣️', 'Hindi and English', 'Talks to customers in the language they\'re comfortable with.'),
              ('✅', 'Your approved scripts', 'Agents follow the scripts and disclosures you approve before go-live.'),
              ('📝', 'Full records', 'Every call transcribed and summarised for your team and audits.')],
       uses_h='What finance teams automate', uses=['Qualifying loan, card and insurance leads', 'Collecting pending KYC and documents', 'EMI, premium and renewal reminders', 'Follow-ups on abandoned applications', 'Answering product and eligibility questions'],
       quote=('I was skeptical about "no engineers needed", but it\'s true. We just reviewed and approved. The team handles everything. Monthly reports are clean.', 'Vikram Kulkarni', 'Founder, FinEdge · Bangalore'),
       faqs=[('Do we control what the agent says?', 'Yes. You review and approve scripts and disclosures before launch, and any changes after.'),
             ('Can it call our leads in Hindi?', 'Yes, plus English and Hinglish.'),
             ('Can data stay in our infrastructure?', 'The Scale plan offers an on-premise deployment option with SLA guarantees. We\'ll go through your requirements on a call.'),
             ('How do we start?', '<a href="contact">Book a demo</a> and we\'ll show an agent built around your products.')],
       related=['ai-voice-agent', 'ai-sales-outreach', 'whatsapp-ai-agent', 'pricing']),
]

ICON_ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>'
names = dict(ALL)


def page(p):
    convo = ''.join(
        (f'<div class="bub sys" style="animation-delay:{0.5 + i * 0.9:.1f}s">{E(t)}</div>' if w == 'sys' else
         f'<div class="bub {w}" style="animation-delay:{0.5 + i * 0.9:.1f}s"><span class="who">{E(who)}</span>{E(t)}</div>')
        for i, (w, who, t) in enumerate(p['convo']))
    feats = ''.join(f'<div class="feat"><div class="f-ico">{i}</div><h3>{E(t)}</h3><p>{E(d)}</p></div>' for i, t, d in p['feats'])
    steps = ''.join(f'<li><b>{E(t)}</b>{E(d)}</li>' for t, d in STEPS)
    faqs = ''.join(f'<details class="faq-item"{" open" if i == 0 else ""}>\n<summary>{E(q)}</summary>\n<div class="faq-a">{a}</div>\n</details>\n' for i, (q, a) in enumerate(p['faqs']))
    quote = ''
    if p.get('quote'):
        q, n, r = p['quote']
        quote = f'<div class="testi-card" style="margin-top:24px"><div class="testi-stars">★★★★★</div><p class="testi-q">{E(q)}</p><div class="testi-author"><div class="testi-av">{"".join(w[0] for w in n.split())}</div><div><div class="testi-name">{E(n)}</div><div class="testi-role">{E(r)}</div></div></div></div>'
    rel = ''.join(f'<a href="{s}">{E(names[s])}</a>' for s in p['related'])
    return f'''title: {p['title']}
description: {p['desc']}
crumb: {p['crumb']}
service: {p['service']}
priority: 0.9
---
<section class="page-hero">
  <div class="hero-blobs"><div class="blob blob-1"></div><div class="blob blob-2"></div><div class="blob blob-3"></div></div>
  <div class="page-hero-inner">
    <div>
      {{{{crumbs}}}}
      <div class="section-eyebrow">{p['eyebrow']}</div>
      <h1>{p['h1']}</h1>
      <p class="lead">{E(p['lead'])}</p>
      <div class="hero-actions">
        <a href="signup" class="btn-violet btn-violet-lg" data-signup="{p['slug']}">Try it free {ICON_ARROW}</a>
        <a href="contact" class="btn-outline-lg">Book a demo</a>
      </div>
      <div class="hero-points">{''.join(f'<span>{E(x)}</span>' for x in p['points'])}</div>
    </div>
    <div class="hero-card" data-tilt>
      <div class="hero-card-top"><span class="status-orb"></span>{E(p['chan'])}</div>
      <div class="hero-card-body">{convo}</div>
    </div>
  </div>
</section>

<section class="sec sec-white">
  <div class="sec-inner">
    <div class="sec-head"><div class="section-eyebrow">// what it does</div><h2 class="section-h2">{E(p['feat_h'])}</h2></div>
    <div class="feat-grid">{feats}</div>
  </div>
</section>

<section class="sec sec-bg">
  <div class="sec-inner split">
    <div>
      <div class="section-eyebrow">// use cases</div>
      <h2 class="section-h2">{E(p['uses_h'])}</h2>
      <ul class="use-points" style="margin-top:22px">{''.join(f'<li><span class="use-check"><svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg></span>{E(u)}</li>' for u in p['uses'])}</ul>
      {quote}
    </div>
    <div>
      <div class="section-eyebrow">// how we launch it</div>
      <h2 class="section-h2">Live in about 5 days.</h2>
      <ol class="steps-v" style="margin-top:22px">{steps}</ol>
    </div>
  </div>
</section>

<section class="sec sec-white">
  <div class="sec-inner">
    <div class="sec-head"><div class="section-eyebrow">// faq</div><h2 class="section-h2">Common questions</h2></div>
    <div class="faq-list">
{faqs}    </div>
  </div>
</section>

<section class="sec sec-bg">
  <div class="sec-inner">
    <div class="cta-band">
      <div><h2>Hear it before you buy.</h2><p>Create a free workspace to try every agent live, or book a demo built around your business.</p></div>
      <div class="cta-actions"><a href="signup" class="btn-white" data-signup="{p['slug']}-cta">Start free →</a><a href="contact" class="btn-white-ghost">Book a demo</a></div>
    </div>
    <div style="margin-top:40px"><div class="section-eyebrow">// keep exploring</div><div class="rel-links">{rel}</div></div>
  </div>
</section>
'''


if __name__ == '__main__':
    for p in PAGES:
        open(os.path.join(ROOT, 'tools', 'pages', p['slug'] + '.html'), 'w', encoding='utf-8').write(page(p))
    print('wrote', len(PAGES), 'landing pages')
