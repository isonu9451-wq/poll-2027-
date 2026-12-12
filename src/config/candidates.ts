export type Language = 'en' | 'hi';

export type CandidateId =
  | 'akhilesh'
  | 'yogi'
  | 'mayawati'
  | 'azad'
  | 'aradhana'
  | 'owaisi';

export interface CandidateConfig {
  id: CandidateId;
  name: Record<Language, string>;
  party: string; // Always kept in English in both EN and HI modes
  partyShort: string;
  ringColor: string;
  photoUrl: string;
  photoCredit: string;
  born: Record<Language, string>;
  currentRole: Record<Language, string>;
  about: Record<Language, string>;
  timeline: Record<Language, string[]>;
  baselineVotes: number;
}

export const CANDIDATES: CandidateConfig[] = [
  {
    id: 'akhilesh',
    name: {
      en: 'Akhilesh Yadav',
      hi: 'अखिलेश यादव',
    },
    party: 'Samajwadi Party',
    partyShort: 'SP',
    ringColor: '#ef4444',
    photoUrl: '/images/akhilesh.jpg',
    photoCredit: 'Wikimedia Commons · Shri Akhilesh Yadav portrait',
    born: {
      en: '1 July 1973 · Saifai, Etawah, Uttar Pradesh',
      hi: '1 जुलाई 1973 · सैफई, इटावा, उत्तर प्रदेश',
    },
    currentRole: {
      en: 'Member of Parliament (Lok Sabha), Kannauj & National President, Samajwadi Party',
      hi: 'सांसद (लोकसभा), कन्नौज एवं राष्ट्रीय अध्यक्ष, Samajwadi Party',
    },
    about: {
      en: 'Akhilesh Yadav served as the 20th Chief Minister of Uttar Pradesh from 2012 to 2017 and later as Leader of the Opposition in the Uttar Pradesh Legislative Assembly (2022–2024). Educated in environmental engineering in Mysuru and Sydney, he leads the Samajwadi Party and currently represents Kannauj in the Lok Sabha.',
      hi: 'अखिलेश यादव 2012 से 2017 तक उत्तर प्रदेश के 20वें मुख्यमंत्री रहे और 2022 से 2024 तक उत्तर प्रदेश विधानसभा में नेता प्रतिपक्ष रहे। मैसूर और सिडनी से पर्यावरण इंजीनियरिंग की शिक्षा प्राप्त करने के बाद वे वर्तमान में कन्नौज से लोकसभा सांसद हैं।',
    },
    timeline: {
      en: [
        '2000–2012 · Elected Member of Parliament, Kannauj (three consecutive terms)',
        '2012–2017 · Chief Minister of Uttar Pradesh; launched Agra–Lucknow Expressway & Lucknow Metro Phase 1',
        '2017–present · National President, Samajwadi Party',
        '2022–2024 · Member of Legislative Assembly (Karhal) & Leader of the Opposition, UP Assembly',
        '2024–present · Member of Parliament, Kannauj',
      ],
      hi: [
        '2000–2012 · कन्नौज से लगातार तीन बार लोकसभा सांसद निर्वाचित',
        '2012–2017 · उत्तर प्रदेश के मुख्यमंत्री; आगरा-लखनऊ एक्सप्रेसवे और लखनऊ मेट्रो चरण-1 की शुरुआत',
        '2017–वर्तमान · Samajwadi Party के राष्ट्रीय अध्यक्ष',
        '2022–2024 · करहल से विधायक एवं उत्तर प्रदेश विधानसभा में नेता प्रतिपक्ष',
        '2024–वर्तमान · कन्नौज से लोकसभा सांसद',
      ],
    },
    baselineVotes: 34200,
  },
  {
    id: 'yogi',
    name: {
      en: 'Yogi Adityanath',
      hi: 'योगी आदित्यनाथ',
    },
    party: 'Bharatiya Janata Party (BJP)',
    partyShort: 'BJP',
    ringColor: '#f97316',
    photoUrl: '/images/yogi.jpg',
    photoCredit: 'Wikimedia Commons · Yogi Adityanath (2026)',
    born: {
      en: '5 June 1972 · Panchur, Pauri Garhwal',
      hi: '5 जून 1972 · पंचूर, पौड़ी गढ़वाल',
    },
    currentRole: {
      en: 'Chief Minister of Uttar Pradesh & MLA, Gorakhpur Urban',
      hi: 'उत्तर प्रदेश के मुख्यमंत्री एवं विधायक, गोरखपुर शहर',
    },
    about: {
      en: 'Yogi Adityanath has served as the Chief Minister of Uttar Pradesh since March 2017, winning a consecutive second term in the 2022 Assembly election. Before taking executive office, he represented Gorakhpur in the Lok Sabha for five consecutive terms starting in 1998 and serves as Mahant of the Gorakhnath Math.',
      hi: 'योगी आदित्यनाथ मार्च 2017 से उत्तर प्रदेश के मुख्यमंत्री हैं और 2022 के विधानसभा चुनाव में लगातार दूसरे कार्यकाल के लिए चुने गए। इससे पहले वे 1998 से लगातार पाँच बार गोरखपुर से लोकसभा सांसद रहे और गोरखनाथ मठ के महंत हैं।',
    },
    timeline: {
      en: [
        '1998–2017 · Elected five consecutive times to Lok Sabha from Gorakhpur',
        '2014–present · Mahant (Head Priest) of Gorakhnath Math',
        '2017–2022 · First term as Chief Minister of Uttar Pradesh; Member of Legislative Council',
        '2022–present · Re-elected Chief Minister; Member of Legislative Assembly from Gorakhpur Urban',
      ],
      hi: [
        '1998–2017 · गोरखपुर से लगातार पाँच बार लोकसभा सांसद निर्वाचित',
        '2014–वर्तमान · गोरखनाथ मठ के महंत',
        '2017–2022 · उत्तर प्रदेश के मुख्यमंत्री के रूप में प्रथम कार्यकाल एवं विधान परिषद सदस्य',
        '2022–वर्तमान · गोरखपुर शहर से विधायक एवं पुनः मुख्यमंत्री पद पर आसीन',
      ],
    },
    baselineVotes: 33800,
  },
  {
    id: 'mayawati',
    name: {
      en: 'Mayawati',
      hi: 'मायावती',
    },
    party: 'Bahujan Samaj Party (BSP)',
    partyShort: 'BSP',
    ringColor: '#3b82f6',
    photoUrl: '/images/mayawati.jpg',
    photoCredit: 'Wikimedia Commons · Mayawati (2016)',
    born: {
      en: '15 January 1956 · New Delhi (ancestral home Badalpur, Gautam Buddha Nagar)',
      hi: '15 जनवरी 1956 · नई दिल्ली (पैतृक निवास बादलपुर, गौतम बुद्ध नगर)',
    },
    currentRole: {
      en: 'National President, Bahujan Samaj Party & Former 4-Term Chief Minister',
      hi: 'राष्ट्रीय अध्यक्ष, Bahujan Samaj Party एवं चार बार की पूर्व मुख्यमंत्री',
    },
    about: {
      en: 'Mayawati has served four terms as Chief Minister of Uttar Pradesh (1995, 1997, 2002–2003, and 2007–2012), including heading a single-party absolute majority government in 2007. A former teacher and law graduate mentored by BSP founder Kanshi Ram, she leads the party nationwide.',
      hi: 'मायावती चार बार उत्तर प्रदेश की मुख्यमंत्री रह चुकी हैं (1995, 1997, 2002–2003 और 2007–2012), जिसमें 2007 में पूर्ण बहुमत की सरकार का नेतृत्व भी शामिल है। बीएसपी संस्थापक कांशीराम के मार्गदर्शन में राजनीति में आईं मायावती वर्तमान में पार्टी की राष्ट्रीय अध्यक्ष हैं।',
    },
    timeline: {
      en: [
        '1989–2004 · Elected to Lok Sabha across Bijnor, Haridwar, and Akbarpur',
        '1995 & 1997 · First and second terms as Chief Minister of Uttar Pradesh',
        '2002–2003 · Third term as Chief Minister of Uttar Pradesh; succeeded Kanshi Ram as BSP President',
        '2007–2012 · Fourth term as Chief Minister leading a full-majority BSP government',
        '2012–2017 · Member of Parliament, Rajya Sabha',
      ],
      hi: [
        '1989–2004 · बिजनौर, हरिद्वार और अकबरपुर से लोकसभा सांसद निर्वाचित',
        '1995 व 1997 · उत्तर प्रदेश की मुख्यमंत्री के रूप में प्रथम एवं द्वितीय कार्यकाल',
        '2002–2003 · तृतीय मुख्यमंत्री कार्यकाल; कांशीराम के बाद BSP राष्ट्रीय अध्यक्ष बनीं',
        '2007–2012 · पूर्ण बहुमत की सरकार के साथ चौथा मुख्यमंत्री कार्यकाल',
        '2012–2017 · राज्यसभा सांसद',
      ],
    },
    baselineVotes: 14600,
  },
  {
    id: 'azad',
    name: {
      en: 'Chandrashekhar Azad',
      hi: 'चंद्रशेखर आज़ाद',
    },
    party: 'Azad Samaj Party (Kanshi Ram)',
    partyShort: 'ASP (KR)',
    ringColor: '#eab308',
    photoUrl: '/images/azad.jpg',
    photoCredit: 'Wikimedia Commons · Chandrashekhar Azad',
    born: {
      en: '3 December 1986 · Chhutmalpur, Saharanpur, Uttar Pradesh',
      hi: '3 दिसंबर 1986 · छुटमलपुर, सहारनपुर, उत्तर प्रदेश',
    },
    currentRole: {
      en: 'Member of Parliament (Lok Sabha), Nagina & National President, Azad Samaj Party (Kanshi Ram)',
      hi: 'सांसद (लोकसभा), नगीना एवं राष्ट्रीय अध्यक्ष, Azad Samaj Party (Kanshi Ram)',
    },
    about: {
      en: 'Chandrashekhar Azad is a lawyer, founder of the Bhim Army, and National President of the Azad Samaj Party (Kanshi Ram). In the 2024 general election, he won the Nagina Lok Sabha constituency in Uttar Pradesh by over 1.5 lakh votes.',
      hi: 'चंद्रशेखर आज़ाद पेशे से अधिवक्ता, भीम आर्मी के संस्थापक और Azad Samaj Party (Kanshi Ram) के राष्ट्रीय अध्यक्ष हैं। 2024 के लोकसभा चुनाव में उन्होंने उत्तर प्रदेश की नगीना सीट से 1.5 लाख से अधिक मतों के अंतर से जीत दर्ज की।',
    },
    timeline: {
      en: [
        '2015 · Co-founded Bhim Army focusing on education and Ambedkarite grassroots advocacy',
        '2020 · Founded Azad Samaj Party (Kanshi Ram) in Uttar Pradesh',
        '2022 · Contested UP Assembly election from Gorakhpur Urban',
        '2024–present · Elected Member of Parliament (Lok Sabha) from Nagina',
      ],
      hi: [
        '2015 · शिक्षा और सामाजिक अधिकारों के लिए भीम आर्मी की सह-स्थापना',
        '2020 · उत्तर प्रदेश में Azad Samaj Party (Kanshi Ram) की स्थापना',
        '2022 · गोरखपुर शहर विधानसभा क्षेत्र से चुनाव लड़ा',
        '2024–वर्तमान · नगीना लोकसभा क्षेत्र से सांसद निर्वाचित',
      ],
    },
    baselineVotes: 9200,
  },
  {
    id: 'aradhana',
    name: {
      en: 'Aradhana Misra "Mona"',
      hi: 'आराधना मिश्रा "मोना"',
    },
    party: 'Indian National Congress',
    partyShort: 'INC',
    ringColor: '#0891b2',
    photoUrl: '/images/aradhana.jpg',
    photoCredit: 'Wikimedia Commons · Aradhana Misra',
    born: {
      en: '20 April 1974 · Pratapgarh, Uttar Pradesh',
      hi: '20 अप्रैल 1974 · प्रतापगढ़, उत्तर प्रदेश',
    },
    currentRole: {
      en: 'MLA, Rampur Khas & Congress Legislative Party Leader, UP Assembly',
      hi: 'विधायक, रामपुर खास एवं कांग्रेस विधानमंडल दल नेता, यूपी विधानसभा',
    },
    about: {
      en: 'Aradhana Misra "Mona" is a three-term Member of the Uttar Pradesh Legislative Assembly from Rampur Khas (Pratapgarh) and serves as Leader of the Congress Legislative Party in the UP Assembly. She holds an MBA and is active in state-level legislative and women-empowerment initiatives.',
      hi: 'आराधना मिश्रा "मोना" प्रतापगढ़ जिले की रामपुर खास सीट से लगातार तीन बार विधायक हैं और उत्तर प्रदेश विधानसभा में कांग्रेस विधानमंडल दल की नेता हैं। उन्होंने एमबीए की शिक्षा प्राप्त की है और प्रदेश की विधायी राजनीति में सक्रिय भूमिका निभाती हैं।',
    },
    timeline: {
      en: [
        '2014 · First elected MLA from Rampur Khas (Pratapgarh) in a legislative by-election',
        '2017 · Re-elected to the Uttar Pradesh Legislative Assembly from Rampur Khas',
        '2019–present · Appointed Leader of the Congress Legislative Party in UP Assembly',
        '2022–present · Won third consecutive term from Rampur Khas',
      ],
      hi: [
        '2014 · रामपुर खास (प्रतापगढ़) उपचुनाव में पहली बार विधायक निर्वाचित',
        '2017 · रामपुर खास से दूसरी बार उत्तर प्रदेश विधानसभा के लिए निर्वाचित',
        '2019–वर्तमान · यूपी विधानसभा में कांग्रेस विधानमंडल दल की नेता नियुक्त',
        '2022–वर्तमान · रामपुर खास से लगातार तीसरी बार विधायक चुनी गईं',
      ],
    },
    baselineVotes: 4800,
  },
  {
    id: 'owaisi',
    name: {
      en: 'Asaduddin Owaisi',
      hi: 'असदुद्दीन ओवैसी',
    },
    party: 'AIMIM',
    partyShort: 'AIMIM',
    ringColor: '#16a34a',
    photoUrl: '/images/owaisi.jpg',
    photoCredit: 'Wikimedia Commons · Asaduddin Owaisi',
    born: {
      en: '13 May 1969 · Hyderabad, Telangana',
      hi: '13 मई 1969 · हैदराबाद, तेलंगाना',
    },
    currentRole: {
      en: 'Member of Parliament (Lok Sabha), Hyderabad & National President, AIMIM',
      hi: 'सांसद (लोकसभा), हैदराबाद एवं राष्ट्रीय अध्यक्ष, AIMIM',
    },
    about: {
      en: 'Asaduddin Owaisi is a barrister trained at Lincoln’s Inn, five-term Lok Sabha Member of Parliament from Hyderabad, and National President of the All India Majlis-e-Ittehadul Muslimeen (AIMIM). His party has expanded electoral participation across several constituencies in Uttar Pradesh.',
      hi: 'असदुद्दीन ओवैसी लिंकन्स इन से प्रशिक्षित बैरिस्टर, हैदराबाद से पांच बार के लोकसभा सांसद और AIMIM के राष्ट्रीय अध्यक्ष हैं। उनकी पार्टी ने उत्तर प्रदेश के विभिन्न क्षेत्रों में अपनी चुनावी भागीदारी का विस्तार किया है।',
    },
    timeline: {
      en: [
        '1994–2004 · Member of Andhra Pradesh Legislative Assembly (Charminar)',
        '2004–present · Five-term Member of Parliament (Lok Sabha), Hyderabad',
        '2008–present · National President, AIMIM; expanded party organization across Uttar Pradesh',
        '2014 · Conferred the Sansad Ratna Award for parliamentary performance',
      ],
      hi: [
        '1994–2004 · चारमीनार से आंध्र प्रदेश विधानसभा के सदस्य',
        '2004–वर्तमान · हैदराबाद से लगातार पांच बार लोकसभा सांसद',
        '2008–वर्तमान · AIMIM के राष्ट्रीय अध्यक्ष; उत्तर प्रदेश में संगठन का विस्तार',
        '2014 · संसदीय कार्यप्रदर्शन के लिए संसद रत्न पुरस्कार से सम्मानित',
      ],
    },
    baselineVotes: 3400,
  },
];

export const CANDIDATE_BY_ID: Record<CandidateId, CandidateConfig> = {
  akhilesh: CANDIDATES[0],
  yogi: CANDIDATES[1],
  mayawati: CANDIDATES[2],
  azad: CANDIDATES[3],
  aradhana: CANDIDATES[4],
  owaisi: CANDIDATES[5],
};

export const ALLOWED_CANDIDATE_IDS = new Set<string>(CANDIDATES.map((c) => c.id));
