export interface SeedCandidate {
  slug: string;
  name: string;
  party: string;
  partyShort: string;
  photoUrl: string;
  photoAttribution: string;
  shortBio: string;
  politicalBackground: string;
  previousPositions: string[];
  achievements: string[];
  constituency: string;
  displayOrder: number;
  seededSampleVotes: number;
}

export const INITIAL_UP_CANDIDATES: SeedCandidate[] = [
  {
    slug: 'yogi-adityanath',
    name: 'Yogi Adityanath',
    party: 'Bharatiya Janata Party (BJP)',
    partyShort: 'BJP',
    photoUrl: '/candidates/yogi-adityanath.jpg',
    photoAttribution: 'Wikimedia Commons (Yogi_Adityanath_2026.jpg)',
    shortBio:
      'Incumbent Chief Minister of Uttar Pradesh since 2017 and Member of the Uttar Pradesh Legislative Assembly representing Gorakhpur Urban.',
    politicalBackground:
      'Elected five consecutive times to the Lok Sabha from Gorakhpur (1998–2017) before assuming office as Chief Minister of Uttar Pradesh in March 2017 and winning a second term in 2022.',
    previousPositions: [
      'Chief Minister of Uttar Pradesh (2017–present)',
      'Member of Legislative Assembly, Gorakhpur Urban (2022–present)',
      'Member of Legislative Council, Uttar Pradesh (2017–2022)',
      'Member of Parliament, Lok Sabha — Gorakhpur (1998–2017)',
    ],
    achievements: [
      'Oversaw state expressway expansion including Purvanchal and Bundelkhand corridors',
      'Led state-level investment summits and One District One Product (ODOP) export promotion',
      'Implemented administrative and law-and-order restructuring across Uttar Pradesh',
    ],
    constituency: 'Gorakhpur Urban',
    displayOrder: 1,
    seededSampleVotes: 35000,
  },
  {
    slug: 'akhilesh-yadav',
    name: 'Akhilesh Yadav',
    party: 'Samajwadi Party (SP)',
    partyShort: 'SP',
    photoUrl: '/candidates/akhilesh-yadav.png',
    photoAttribution: 'Wikimedia Commons (Shri_Akhilesh_Yadav.png)',
    shortBio:
      'National President of the Samajwadi Party, Member of Parliament from Kannauj, and former Chief Minister of Uttar Pradesh (2012–2017).',
    politicalBackground:
      'First elected to the Lok Sabha from Kannauj in 2000; served as Chief Minister of Uttar Pradesh from 2012 to 2017, Leader of Opposition in the UP Assembly (2022–2024), and currently serves as Lok Sabha MP from Kannauj.',
    previousPositions: [
      'Member of Parliament, Lok Sabha — Kannauj (2024–present; 2000–2012)',
      'Leader of the Opposition, UP Legislative Assembly (2022–2024)',
      'Chief Minister of Uttar Pradesh (2012–2017)',
      'Member of Parliament, Lok Sabha — Azamgarh (2019–2022)',
    ],
    achievements: [
      'Commissioned the Agra–Lucknow Expressway and Lucknow Metro Phase 1 during his tenure as Chief Minister',
      'Introduced the Dial-100 emergency police response system and Janeshwar Mishra Park project',
      'Led the Samajwadi Party to 37 seats in Uttar Pradesh during the 2024 Lok Sabha elections',
    ],
    constituency: 'Kannauj',
    displayOrder: 2,
    seededSampleVotes: 45000,
  },
  {
    slug: 'mayawati',
    name: 'Mayawati',
    party: 'Bahujan Samaj Party (BSP)',
    partyShort: 'BSP',
    photoUrl: '/candidates/mayawati.jpg',
    photoAttribution: 'Wikimedia Commons (Mayawati_in_2016.jpg)',
    shortBio:
      'National President of the Bahujan Samaj Party and four-time Chief Minister of Uttar Pradesh.',
    politicalBackground:
      'Mentored by BSP founder Kanshi Ram, Mayawati first became Chief Minister of Uttar Pradesh in 1995 and served four terms (1995, 1997, 2002–2003, and 2007–2012), including leading a single-party majority government in 2007.',
    previousPositions: [
      'Chief Minister of Uttar Pradesh (1995, 1997, 2002–2003, 2007–2012)',
      'Member of Parliament, Rajya Sabha (1994–1996, 2012–2017)',
      'Member of Parliament, Lok Sabha — Bijnor, Haridwar, Akbarpur',
      'National President, Bahujan Samaj Party (2003–present)',
    ],
    achievements: [
      'First woman from a Scheduled Caste background to serve as Chief Minister of an Indian state',
      'Oversaw construction of the Yamuna Expressway and creation of new administrative districts',
      'Expanded social welfare and urban infrastructure initiatives across Lucknow and Noida',
    ],
    constituency: 'Statewide Leadership',
    displayOrder: 3,
    seededSampleVotes: 10000,
  },
  {
    slug: 'chandrashekhar-azad',
    name: 'Chandrashekhar Azad',
    party: 'Azad Samaj Party (Kanshi Ram)',
    partyShort: 'ASP (KR)',
    photoUrl: '/candidates/chandrashekhar-azad.jpg',
    photoAttribution: 'Wikimedia Commons (Chandrashekhar_Azad_(politician).jpg)',
    shortBio:
      'Member of Parliament representing Nagina in Uttar Pradesh, founder of the Bhim Army, and President of the Azad Samaj Party (Kanshi Ram).',
    politicalBackground:
      'Trained as a lawyer in Saharanpur before co-founding the Bhim Army in 2015 and launching the Azad Samaj Party (Kanshi Ram) in 2020; won the Nagina Lok Sabha seat in 2024.',
    previousPositions: [
      'Member of Parliament, Lok Sabha — Nagina (2024–present)',
      'National President, Azad Samaj Party (Kanshi Ram) (2020–present)',
      'Co-founder, Bhim Army (2015–present)',
    ],
    achievements: [
      'Elected to Lok Sabha from Nagina in 2024 with a margin exceeding 1.5 lakh votes',
      'Advocated for constitutional rights, education access, and Dalit-Bahujan representation in western UP',
      'Expanded Azad Samaj Party organizational presence across Uttar Pradesh assemblies',
    ],
    constituency: 'Nagina',
    displayOrder: 4,
    seededSampleVotes: 10000,
  },
];

export const ALLOWED_CM_CANDIDATE_SLUGS = new Set(
  INITIAL_UP_CANDIDATES.map((c) => c.slug),
);

export const INITIAL_SEEDED_VOTES_BY_SLUG: Record<string, number> = Object.fromEntries(
  INITIAL_UP_CANDIDATES.map((c) => [c.slug, c.seededSampleVotes]),
);

