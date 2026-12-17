// FICTIONAL DEMONSTRATION DATA.
// All proposals, names, comments, votes and polls below are invented for the
// prototype. They do not represent real people, official statistics or
// government decisions.

export const CATEGORIES = [
  'Education',
  'Healthcare',
  'Economy',
  'Transportation',
  'Environment',
  'Public Infrastructure',
  'Animal Welfare',
  'Public Safety',
  'Digital Government',
  'Other',
];

export const DISTRICTS = [
  { id: 'Nicosia', label: 'Nicosia (Lefkoşa)' },
  { id: 'Kyrenia', label: 'Kyrenia (Girne)' },
  { id: 'Famagusta', label: 'Famagusta (Gazimağusa)' },
  { id: 'Morphou', label: 'Morphou (Güzelyurt)' },
  { id: 'Iskele', label: 'Iskele (İskele)' },
  { id: 'Lefke', label: 'Lefke' },
];

export const STATUSES = ['Submitted', 'Under Review', 'In Progress', 'Resolved', 'Rejected'];

const DAY = 86400000;
function daysAgo(n, hour = 10) {
  const d = new Date(Date.now() - n * DAY);
  d.setHours(hour, (n * 7) % 60, 0, 0);
  return d.toISOString();
}

let cid = 0;
function c(author, text, ago) {
  cid += 1;
  return { id: `demo-c${cid}`, author, text, createdAt: daysAgo(ago, 14), browserId: 'demo' };
}

function history(created, steps) {
  const h = [{ status: 'Submitted', note: 'Proposal submitted by a citizen.', date: daysAgo(created) }];
  for (const [status, note, ago] of steps) h.push({ status, note, date: daysAgo(ago, 11) });
  return h;
}

function p(id, data) {
  const statusHistory = history(data.ago, data.steps || []);
  return {
    id,
    title: data.title,
    category: data.category,
    district: data.district,
    problem: data.problem,
    solution: data.solution,
    summary: data.summary,
    author: data.author || '',
    anonymous: !data.author,
    createdAt: daysAgo(data.ago),
    status: statusHistory[statusHistory.length - 1].status,
    statusHistory,
    support: data.support,
    oppose: data.oppose,
    comments: data.comments || [],
    aiAssisted: !!data.ai,
    browserId: 'demo',
    demo: true,
  };
}

export const DEMO_PROPOSALS = [
  p('demo-1', {
    title: 'More Frequent Buses Between Nicosia and Kyrenia for Students',
    category: 'Transportation', district: 'Nicosia', ago: 34, author: 'Ayşe K.', support: 142, oppose: 9, ai: true,
    problem: 'Bus services between Nicosia and Kyrenia run infrequently, especially in the early morning and evening. University students who live in Kyrenia often miss the start of classes or wait a long time to return home.',
    solution: 'Consider adding extra departures during morning and late-afternoon peak hours and aligning timetables with common university class times. A published, reliable schedule could also help students plan their journeys.',
    summary: 'A proposal to improve bus frequency and timetables for students travelling between Nicosia and Kyrenia.',
    steps: [['Under Review', 'Forwarded to the transport working group for evaluation (demo).', 25], ['In Progress', 'Timetable review with operators started (demo).', 10]],
    comments: [c('Mehmet D.', 'I take this route every day. The 8 o\'clock bus is always full.', 30), c('Anonymous citizen', 'A student discount card would also help.', 21), c('Elena P.', 'Real-time bus tracking would make a big difference.', 12)],
  }),
  p('demo-2', {
    title: 'Expanded Scholarship and Housing Support for University Students',
    category: 'Education', district: 'Famagusta', ago: 29, author: 'Can Y.', support: 98, oppose: 14,
    problem: 'Many local students struggle with rising rent and living costs near university campuses, and some consider leaving their studies for full-time work.',
    solution: 'Explore a needs-based support scheme combining small scholarships and affordable student housing options, developed together with universities and municipalities.',
    summary: 'A proposal to help students stay in education through financial and housing support.',
    steps: [['Under Review', 'Under evaluation by the education committee (demo).', 18]],
    comments: [c('Zeynep A.', 'Dormitory capacity is a real problem every September.', 26), c('Anonymous citizen', 'Support should be transparent and based on clear criteria.', 15)],
  }),
  p('demo-3', {
    title: 'Shorter Waiting Times at Public Hospital Outpatient Clinics',
    category: 'Healthcare', district: 'Nicosia', ago: 41, support: 167, oppose: 6,
    problem: 'Patients report long waiting times for outpatient appointments and crowded waiting areas, which is especially difficult for elderly people and parents with young children.',
    solution: 'Consider an online or SMS appointment system with time slots, and a simple digital queue display so patients do not need to wait in crowded rooms.',
    summary: 'A proposal to reduce waiting times through appointment scheduling and digital queue management.',
    steps: [['Under Review', 'Received by the health services department (demo).', 33], ['In Progress', 'Pilot appointment system being planned for one clinic (demo).', 14]],
    comments: [c('Hasan T.', 'My father waited almost the whole morning last week.', 39), c('Maria S.', 'SMS reminders would also reduce missed appointments.', 20)],
  }),
  p('demo-4', {
    title: 'Reducing Water Loss from Aging Pipe Networks',
    category: 'Public Infrastructure', district: 'Famagusta', ago: 50, author: 'Derya Ö.', support: 121, oppose: 4,
    problem: 'Visible leaks from old water pipes are common in several neighbourhoods, and water is often lost before reaching homes during the hot summer months.',
    solution: 'Consider a leak-reporting channel for residents and a step-by-step plan to inspect and replace the oldest pipe sections first.',
    summary: 'A proposal to reduce water waste by detecting and repairing leaks in the distribution network.',
    steps: [['Under Review', 'Assessed by the municipal water department (demo).', 40], ['In Progress', 'Leak inspection started in two neighbourhoods (demo).', 22], ['Resolved', 'Online leak-reporting form launched and first repairs completed (demo).', 5]],
    comments: [c('Anonymous citizen', 'There has been a leak on our street for months.', 45), c('Ali R.', 'Glad to see this moving forward.', 4)],
  }),
  p('demo-5', {
    title: 'Neighbourhood Recycling Points for Plastic, Glass and Paper',
    category: 'Environment', district: 'Kyrenia', ago: 22, author: 'Selin B.', support: 134, oppose: 11, ai: true,
    problem: 'Many residents want to recycle but there are few collection points, so plastic, glass and paper usually end up in general waste.',
    solution: 'Consider placing clearly labelled recycling containers in each neighbourhood and running a short awareness campaign explaining what can be recycled.',
    summary: 'A proposal to make recycling easier through accessible neighbourhood collection points.',
    steps: [['Under Review', 'Received by the environment office (demo).', 12]],
    comments: [c('Kemal G.', 'Schools could take part in the awareness campaign.', 18), c('Anonymous citizen', 'Please also include battery collection.', 9)],
  }),
  p('demo-6', {
    title: 'Regular Maintenance of Potholes on Rural Roads',
    category: 'Public Infrastructure', district: 'Morphou', ago: 37, support: 88, oppose: 7,
    problem: 'Several rural roads around villages have deep potholes that damage vehicles and are dangerous for motorcyclists, especially after rain.',
    solution: 'Consider a seasonal road inspection schedule and an easy way for residents to report potholes with a photo and location.',
    summary: 'A proposal to improve road safety through regular maintenance and citizen reporting.',
    steps: [['Under Review', 'Forwarded to road maintenance services (demo).', 28]],
    comments: [c('Orhan E.', 'The road to the orange groves is in very poor condition.', 33)],
  }),
  p('demo-7', {
    title: 'Support for Animal Shelters and Neutering Programmes',
    category: 'Animal Welfare', district: 'Kyrenia', ago: 19, author: 'Deniz M.', support: 156, oppose: 12,
    problem: 'Shelters for stray dogs and cats are often full and depend on volunteers and donations. The number of stray animals continues to grow in some areas.',
    solution: 'Explore a cooperation programme between municipalities, veterinarians and volunteer groups for free or low-cost neutering and basic shelter support.',
    summary: 'A proposal to improve the welfare of stray animals through shelters and neutering programmes.',
    steps: [['Under Review', 'Under discussion with municipal veterinary services (demo).', 8]],
    comments: [c('Anonymous citizen', 'Volunteers are doing amazing work but they need help.', 17), c('Lisa W.', 'An adoption day each month could also help.', 10), c('Burak S.', 'Microchipping should be encouraged too.', 6)],
  }),
  p('demo-8', {
    title: 'Online Applications for Common Government Documents',
    category: 'Digital Government', district: 'Nicosia', ago: 27, author: 'Emre C.', support: 175, oppose: 5, ai: true,
    problem: 'Many common documents and certificates still require visiting an office in person, sometimes several times, which costs citizens time and travel.',
    solution: 'Consider gradually moving the most frequently requested documents to a secure online application and tracking system, while keeping in-person service for those who need it.',
    summary: 'A proposal to save citizens time by offering common public services online.',
    steps: [['Under Review', 'Received by the digital services team (demo).', 20], ['In Progress', 'Requirements analysis for an online portal started (demo).', 7]],
    comments: [c('Fatma Y.', 'I lost a full working day for one signature.', 25), c('Anonymous citizen', 'Elderly citizens should still have in-person options.', 16)],
  }),
  p('demo-9', {
    title: 'Safer Pedestrian Crossings Near Schools',
    category: 'Public Safety', district: 'Famagusta', ago: 15, support: 129, oppose: 3,
    problem: 'Some schools are located on busy roads without clearly marked crossings, and children cross between moving cars during drop-off and pick-up times.',
    solution: 'Consider painted crossings, speed bumps and warning signs near school entrances, and crossing assistants during peak school hours.',
    summary: 'A proposal to protect children near schools with safer crossings and traffic calming.',
    comments: [c('Anonymous citizen', 'Drivers go far too fast near our primary school.', 13)],
  }),
  p('demo-10', {
    title: 'Solar Panels on Public Buildings',
    category: 'Environment', district: 'Lefke', ago: 44, author: 'Murat A.', support: 112, oppose: 18,
    problem: 'Public buildings use a lot of electricity for cooling in summer, while the island receives strong sunshine for most of the year.',
    solution: 'Explore installing solar panels on suitable public building roofs, starting with a small pilot project to measure savings before expanding.',
    summary: 'A proposal to use renewable solar energy on public buildings.',
    steps: [['Under Review', 'Feasibility discussion with the energy department (demo).', 30]],
    comments: [c('Gül N.', 'Schools would be a good place to start and also educational.', 40), c('Anonymous citizen', 'What about maintenance costs?', 31)],
  }),
  p('demo-11', {
    title: 'Wheelchair Access to Public Buildings and Offices',
    category: 'Public Infrastructure', district: 'Nicosia', ago: 12, author: 'Kerem İ.', support: 103, oppose: 2,
    problem: 'Several public offices have stairs at the entrance and no ramp or lift, making them difficult or impossible to access for wheelchair users and elderly citizens.',
    solution: 'Consider an accessibility check of frequently visited public buildings and adding ramps, handrails and accessible service desks where needed.',
    summary: 'A proposal to make public buildings accessible to people with disabilities.',
    comments: [c('Anonymous citizen', 'Accessible toilets are also missing in many buildings.', 10)],
  }),
  p('demo-12', {
    title: 'Better Street Lighting in Residential Areas',
    category: 'Public Infrastructure', district: 'Iskele', ago: 9, support: 77, oppose: 4,
    problem: 'Some residential streets have broken or missing street lights, which makes residents feel unsafe walking at night.',
    solution: 'Consider repairing broken lights and installing energy-efficient LED lighting on poorly lit streets, with a simple way to report outages.',
    summary: 'A proposal to improve night-time safety with better street lighting.',
    comments: [c('Ahmet K.', 'LED lights would also save energy.', 7)],
  }),
  p('demo-13', {
    title: 'Mental Health Support Services for Young People',
    category: 'Healthcare', district: 'Kyrenia', ago: 24, author: 'Ece T.', support: 94, oppose: 5,
    problem: 'Young people and students have limited access to free counselling, and many do not know where to ask for help.',
    solution: 'Explore free counselling hours at youth centres and universities and a simple information page listing available support services.',
    summary: 'A proposal to improve access to mental health support for young people.',
    steps: [['Under Review', 'Shared with health and youth services (demo).', 16]],
    comments: [c('Anonymous citizen', 'Anonymous online chat support could help those who feel shy.', 22)],
  }),
  p('demo-14', {
    title: 'Support for Small Local Businesses and Village Producers',
    category: 'Economy', district: 'Morphou', ago: 31, support: 81, oppose: 10,
    problem: 'Small producers, such as citrus farmers and village food makers, find it hard to reach customers and compete with large suppliers.',
    solution: 'Consider weekly local producer markets and a simple online directory where residents can find local products.',
    summary: 'A proposal to strengthen the local economy by connecting small producers with customers.',
    steps: [['Rejected', 'Merged with a broader local economy proposal (demo).', 11]],
    comments: [c('Anonymous citizen', 'The Güzelyurt orange festival shows there is demand.', 27)],
  }),
  p('demo-15', {
    title: 'Park-and-Ride Areas to Reduce City Centre Traffic',
    category: 'Transportation', district: 'Nicosia', ago: 6, author: 'Tolga V.', support: 58, oppose: 21,
    problem: 'Traffic and parking in the city centre are difficult during working hours, causing delays and frustration for commuters.',
    solution: 'Explore park-and-ride areas at the edge of the city connected to the centre with frequent shuttle buses.',
    summary: 'A proposal to reduce city centre congestion through park-and-ride options.',
    comments: [c('Anonymous citizen', 'Only works if the shuttle is frequent and reliable.', 5)],
  }),
  p('demo-16', {
    title: 'Beach Cleanliness and Waste Bins Along the Coast',
    category: 'Environment', district: 'Iskele', ago: 17, support: 109, oppose: 3,
    problem: 'Plastic waste is often left on beaches, particularly after busy summer weekends, and there are not enough bins near popular spots.',
    solution: 'Consider additional bins with regular collection in summer, volunteer clean-up days, and information signs encouraging visitors to take waste with them.',
    summary: 'A proposal to keep beaches clean through better waste facilities and community clean-ups.',
    steps: [['Under Review', 'Received by coastal services (demo).', 9]],
    comments: [c('Sophie L.', 'Count me in for a clean-up day!', 14), c('Anonymous citizen', 'Recycling bins near beaches would be great too.', 8)],
  }),
  p('demo-17', {
    title: 'Digital Library and Study Spaces for Students',
    category: 'Education', district: 'Lefke', ago: 11, author: 'Nazlı F.', support: 66, oppose: 2, ai: true,
    problem: 'Students in smaller towns have few quiet places to study with reliable internet access, especially during exam periods.',
    solution: 'Consider opening extended-hours study rooms in public libraries or community centres with free Wi-Fi and access to digital learning resources.',
    summary: 'A proposal to provide better study spaces and digital resources for students.',
    comments: [c('Anonymous citizen', 'The library closes too early during exam season.', 9)],
  }),
  p('demo-18', {
    title: 'Faster Emergency Response in Rural Villages',
    category: 'Public Safety', district: 'Lefke', ago: 39, support: 92, oppose: 4,
    problem: 'Residents of remote villages are concerned that ambulances and emergency services take longer to arrive because of distance and unclear addresses.',
    solution: 'Explore clearer address signs for village houses and first-aid training for local volunteers who can help until professional services arrive.',
    summary: 'A proposal to improve emergency response for rural communities.',
    steps: [['Under Review', 'Under evaluation by emergency services (demo).', 29], ['Resolved', 'Village address signage programme completed in pilot villages (demo).', 3]],
    comments: [c('Anonymous citizen', 'House numbers are missing in many villages.', 35)],
  }),
  p('demo-19', {
    title: 'Online Public Transport Timetables and Route Map',
    category: 'Digital Government', district: 'Famagusta', ago: 4, support: 47, oppose: 1,
    problem: 'Bus timetables and routes are hard to find, and visitors and new residents often do not know which bus to take.',
    solution: 'Consider publishing up-to-date timetables and a simple route map online in English and Turkish, also accessible on mobile phones.',
    summary: 'A proposal to make public transport information easy to find online.',
    comments: [],
  }),
  p('demo-20', {
    title: 'Shaded Bus Stops for Hot Summer Days',
    category: 'Transportation', district: 'Iskele', ago: 2, author: 'Gizem H.', support: 39, oppose: 2,
    problem: 'Many bus stops have no shelter, and passengers including elderly people wait in strong sun during the summer.',
    solution: 'Consider adding simple shaded shelters and benches at the busiest bus stops first.',
    summary: 'A proposal to make waiting for the bus safer and more comfortable in summer.',
    comments: [],
  }),
];

// Fictional official responses from demonstration institution accounts (see institutions.js).
const DEMO_RESPONSES = {
  'demo-1': [['dep-transport', 'Thank you for raising this. Together with bus operators we have started reviewing morning and late-afternoon timetables on the Nicosia–Kyrenia route, with attention to common university class times. We will publish the outcome of the review on this page. (Fictional demo response.)', 10]],
  'demo-3': [['dep-health', 'Thank you for this proposal. A pilot appointment system with fixed time slots is being planned for one outpatient clinic, and SMS reminders are part of the assessment. Results of the pilot will be shared here. (Fictional demo response.)', 14]],
  'demo-4': [
    ['mun-famagusta', 'Thank you for the reports. Leak inspections have started in two neighbourhoods, beginning with the oldest pipe sections. (Fictional demo response.)', 22],
    ['mun-famagusta', 'An online leak-reporting form is now available and the first repairs have been completed. Thank you to everyone who reported leaks. (Fictional demo response.)', 5],
  ],
  'demo-5': [['mun-kyrenia', 'Thank you for this proposal. The environment office is assessing possible locations for neighbourhood recycling points and will consider the suggestion to involve schools. (Fictional demo response.)', 12]],
  'demo-8': [['dep-digital', 'Thank you. Moving common document applications online is under way, starting with the most requested certificates. Progress will be posted on this page. (Fictional demo response.)', 8]],
  'demo-14': [['dep-economy', 'Thank you for the proposal. It cannot be taken forward in its current form because it overlaps with an existing support scheme; we encourage you to submit specific gaps in that scheme as a new proposal. (Fictional demo response.)', 3]],
  'demo-18': [['mun-lefke', 'Thank you. Response routes to rural villages were reviewed together with emergency services and the changes have been completed. (Fictional demo response.)', 6]],
};
for (const prop of DEMO_PROPOSALS) {
  prop.responses = (DEMO_RESPONSES[prop.id] || []).map(([institutionId, text, ago], i) => ({
    id: `${prop.id}-r${i + 1}`, institutionId, text, createdAt: daysAgo(ago, 12),
    // fictional demo ratings so the satisfaction metric is not empty on first launch
    helpful: { yes: 5 + ((prop.id.length * 7 + i * 11) % 13), no: 1 + ((prop.id.length * 3 + i * 5) % 5) },
  }));
}

export const DEMO_POLLS = [
  {
    id: 'poll-1',
    question: 'Which public transport improvement matters most to you?',
    description: 'Help prioritise ideas for buses and public transport.',
    category: 'Transportation',
    createdAt: daysAgo(20),
    closed: false,
    options: [
      { id: 'a', label: 'More frequent buses', votes: 64 },
      { id: 'b', label: 'Online timetables and live tracking', votes: 41 },
      { id: 'c', label: 'Better bus stops and shelters', votes: 23 },
      { id: 'd', label: 'Student and senior discounts', votes: 37 },
    ],
  },
  {
    id: 'poll-2',
    question: 'Which education area should receive more attention?',
    description: 'Informal community input on education priorities.',
    category: 'Education',
    createdAt: daysAgo(16),
    closed: false,
    options: [
      { id: 'a', label: 'Student housing and scholarships', votes: 52 },
      { id: 'b', label: 'Digital learning resources', votes: 29 },
      { id: 'c', label: 'Teacher training', votes: 33 },
      { id: 'd', label: 'Study spaces and libraries', votes: 26 },
    ],
  },
  {
    id: 'poll-3',
    question: 'What would most improve your experience with public healthcare?',
    description: 'Share which healthcare improvement you would value most.',
    category: 'Healthcare',
    createdAt: daysAgo(12),
    closed: false,
    options: [
      { id: 'a', label: 'Online appointment booking', votes: 71 },
      { id: 'b', label: 'Shorter waiting times', votes: 58 },
      { id: 'c', label: 'More specialist doctors', votes: 44 },
      { id: 'd', label: 'Mental health services', votes: 30 },
    ],
  },
  {
    id: 'poll-4',
    question: 'Which environmental action should be prioritised?',
    description: 'Informal poll on environmental protection.',
    category: 'Environment',
    createdAt: daysAgo(9),
    closed: false,
    options: [
      { id: 'a', label: 'Recycling facilities', votes: 48 },
      { id: 'b', label: 'Renewable energy', votes: 45 },
      { id: 'c', label: 'Water conservation', votes: 39 },
      { id: 'd', label: 'Clean beaches and green spaces', votes: 31 },
    ],
  },
  {
    id: 'poll-5',
    question: 'Which public service would you most like to use online?',
    description: 'Digital government priorities.',
    category: 'Digital Government',
    createdAt: daysAgo(30),
    closed: true,
    options: [
      { id: 'a', label: 'Certificates and official documents', votes: 83 },
      { id: 'b', label: 'Tax and bill payments', votes: 46 },
      { id: 'c', label: 'Vehicle and licence services', votes: 38 },
      { id: 'd', label: 'Appointments with public offices', votes: 34 },
    ],
  },
];
