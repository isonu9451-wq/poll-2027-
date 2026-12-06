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
  },
  {
    slug: 'priyanka-gandhi-vadra',
    name: 'Priyanka Gandhi Vadra',
    party: 'Indian National Congress',
    partyShort: 'INC',
    photoUrl: '/candidates/priyanka-gandhi-vadra.jpg',
    photoAttribution: 'Wikimedia Commons (Priyanka_Gandhi_Vadra_(7).jpg)',
    shortBio:
      'Member of Parliament in the Lok Sabha and All India Congress Committee (AICC) General Secretary with extensive organizational oversight in Uttar Pradesh.',
    politicalBackground:
      'Appointed AICC General Secretary in charge of eastern Uttar Pradesh in 2019 and subsequently all of Uttar Pradesh until 2023; elected to the Lok Sabha from Wayanad in 2024.',
    previousPositions: [
      'Member of Parliament, Lok Sabha (2024–present)',
      'AICC General Secretary In-Charge, Uttar Pradesh (2019–2023)',
      'Campaign Manager for Raebareli and Amethi parliamentary constituencies',
    ],
    achievements: [
      'Spearheaded the "Ladki Hoon, Lad Sakti Hoon" women-focused political campaign in UP (2022)',
      'Rebuilt grassroots organizational committees across Uttar Pradesh districts',
      'Coordinated alliance negotiations in Uttar Pradesh for the 2024 general election',
    ],
    constituency: 'National & UP Organization',
    displayOrder: 4,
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
    displayOrder: 5,
  },
  {
    slug: 'keshav-prasad-maurya',
    name: 'Keshav Prasad Maurya',
    party: 'Bharatiya Janata Party (BJP)',
    partyShort: 'BJP',
    photoUrl: '/candidates/keshav-prasad-maurya.jpg',
    photoAttribution: 'Wikimedia Commons (GODL-India)',
    shortBio:
      'Deputy Chief Minister of Uttar Pradesh and senior BJP leader overseeing Rural Development and Panchayati Raj portfolios.',
    politicalBackground:
      'Former BJP Uttar Pradesh State President (2016–2017) who led the party organizational campaign during the 2017 assembly elections, after serving as Lok Sabha MP from Phulpur (2014–2017).',
    previousPositions: [
      'Deputy Chief Minister of Uttar Pradesh (2017–present)',
      'Member of Legislative Council, Uttar Pradesh (2017–present)',
      'President, BJP Uttar Pradesh (2016–2017)',
      'Member of Parliament, Lok Sabha — Phulpur (2014–2017)',
    ],
    achievements: [
      'Oversaw state Public Works Department (PWD) road connectivity expansion (2017–2022)',
      'Directed rural livelihoods and panchayat infrastructure programs as Rural Development Minister',
      'Played a key organizational role in BJP’s 2017 Uttar Pradesh assembly victory',
    ],
    constituency: 'Prayagraj Region',
    displayOrder: 6,
  },
  {
    slug: 'brajesh-pathak',
    name: 'Brajesh Pathak',
    party: 'Bharatiya Janata Party (BJP)',
    partyShort: 'BJP',
    photoUrl: '/candidates/brajesh-pathak.jpg',
    photoAttribution: 'Wikimedia Commons (Brajesh_Pathak.jpg)',
    shortBio:
      'Deputy Chief Minister of Uttar Pradesh holding Health and Medical Education portfolios, and MLA from Lucknow Cantonment.',
    politicalBackground:
      'Former Lok Sabha MP from Unnao (2004–2009) and Rajya Sabha MP (2008–2014); elected to the UP Legislative Assembly from Lucknow Central (2017) and Lucknow Cantonment (2022).',
    previousPositions: [
      'Deputy Chief Minister of Uttar Pradesh (2022–present)',
      'Cabinet Minister for Law & Justice, UP (2017–2022)',
      'Member of Legislative Assembly — Lucknow Cantonment (2022–present)',
      'Member of Parliament — Rajya Sabha & Lok Sabha (Unnao)',
    ],
    achievements: [
      'Oversaw medical college expansion and district hospital capacity upgrades across Uttar Pradesh',
      'Managed legislative and judicial administration modernization as Law Minister (2017–2022)',
      'Represented urban Lucknow constituencies in consecutive state assembly terms',
    ],
    constituency: 'Lucknow Cantonment',
    displayOrder: 7,
  },
  {
    slug: 'aradhana-mishra',
    name: 'Aradhana Mishra',
    party: 'Indian National Congress',
    partyShort: 'INC',
    photoUrl: '/candidates/aradhana-mishra.png',
    photoAttribution: 'Wikimedia Commons (Aradhana_Misra.png)',
    shortBio:
      'Congress Legislature Party (CLP) Leader in the Uttar Pradesh Legislative Assembly and three-term MLA from Rampur Khas.',
    politicalBackground:
      'Elected continuously from the Rampur Khas assembly constituency in Pratapgarh district since 2014; currently leads the Indian National Congress legislative wing in the UP Vidhan Sabha.',
    previousPositions: [
      'Leader, Congress Legislature Party — UP Assembly (2019–present)',
      'Member of Legislative Assembly — Rampur Khas (2014–present)',
    ],
    achievements: [
      'Three-term elected legislator representing Rampur Khas in Pratapgarh district',
      'Leads opposition legislative debates on rural welfare, agriculture, and governance in the UP Assembly',
      'Key parliamentary voice for the Indian National Congress inside the state legislature',
    ],
    constituency: 'Rampur Khas',
    displayOrder: 8,
  },
];
