import type { Language } from './candidates';

export interface Translations {
  monogram: string;
  brandName: string;
  brandSubtitle: string;
  menuOpenLabel: string;
  menuLeaderboard: string;
  menuDistrictResults: string;
  menuAbout: string;
  menuContact: string;
  menuPrivacy: string;
  menuTerms: string;
  menuInstallPwa: string;
  menuIosInstallPwa: string;
  iosInstallTitle: string;
  iosInstallStep1: string;
  iosInstallStep2: string;
  iosInstallClose: string;
  liveBadge: string;
  pollOpenUpdated: string;
  offlineRetrying: string;
  heroTitlePrefix: string;
  heroTitleHighlight: string;
  heroTitleSuffix: string;
  heroSubtext: string;
  heroCta: string;
  sessionVotedBadge: string;
  profileBtn: string;
  voteBtn: string;
  votesWord: string;
  footerDisclaimer: string;
  bornLabel: string;
  currentRoleLabel: string;
  aboutLabel: string;
  timelineLabel: string;
  profileFootnote: string;
  voteForPrefix: string;
  stepOfPrefix: string;
  backBtn: string;
  closeBtn: string;
  step1Title: string;
  step1Subtitle: string;
  consentLabel: string;
  alreadyVotedTitle: string;
  alreadyVotedHint: string;
  useDifferentGoogleBtn: string;
  googleUnconfiguredTitle: string;
  googleUnconfiguredBody: string;
  verifyingGoogle: string;
  step2Title: string;
  step2Subtitle: string;
  ageUnit: string;
  nextBtn: string;
  step3Title: string;
  step3Subtitle: string;
  searchDistrictPlaceholder: string;
  noDistrictsFound: string;
  step4Title: string;
  step4Subtitle: string;
  summaryCandidate: string;
  summaryAge: string;
  summaryDistrict: string;
  castVoteBtn: string;
  submittingVoteBtn: string;
  voteRecordedTitle: string;
  voteRecordedBody: string;
  sharePollBtn: string;
  linkCopiedToast: string;
  doneBtn: string;
  districtResultsTitle: string;
  districtSummaryTitle: string;
  districtSummaryNote: string;
  districtSummaryEmpty: string;
  districtsLedUnit: string;
  sortAZ: string;
  sortMostVotes: string;
  regionAll: string;
  notEnoughVotesYet: string;
  verifiedVotesLabel: string;
  simulatedVotesLabel: string;
  simulatedShort: string;
  verifiedShort: string;
  districtDetailDisclaimer: string;
  districtCandidateBreakdown: string;
  howItWorksTitle: string;
  howItWorksStep1Title: string;
  howItWorksStep1Body: string;
  howItWorksStep2Title: string;
  howItWorksStep2Body: string;
  howItWorksStep3Title: string;
  howItWorksStep3Body: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    monogram: 'J',
    brandName: 'Janmat',
    brandSubtitle: 'UP 2027 · Public Choice',
    menuOpenLabel: 'Open navigation menu',
    menuLeaderboard: 'Leaderboard',
    menuDistrictResults: 'District Results',
    menuAbout: 'About',
    menuContact: 'Contact',
    menuPrivacy: 'Privacy',
    menuTerms: 'Terms',
    menuInstallPwa: 'Add Janmat to Home Screen',
    menuIosInstallPwa: 'Install Janmat on iPhone / iPad',
    iosInstallTitle: 'Add Janmat to Home Screen',
    iosInstallStep1: '1. Tap the Share icon in the Safari toolbar.',
    iosInstallStep2: '2. Scroll down and tap "Add to Home Screen".',
    iosInstallClose: 'Got it',
    liveBadge: 'LIVE',
    pollOpenUpdated: 'Poll open · Updated',
    offlineRetrying: 'Offline · Retrying',
    heroTitlePrefix: 'Who should lead ',
    heroTitleHighlight: 'Uttar Pradesh?',
    heroTitleSuffix: '',
    heroSubtext: 'One Google-verified public vote per account across all 75 districts.',
    heroCta: 'See live leaderboard ↓',
    sessionVotedBadge: 'You voted in this session',
    profileBtn: 'Profile',
    voteBtn: 'Vote',
    votesWord: 'votes',
    footerDisclaimer:
      'Janmat · Unofficial public opinion poll. Not an election result or prediction. Totals include baseline sample votes.',
    bornLabel: 'Born',
    currentRoleLabel: 'Current Role',
    aboutLabel: 'About',
    timelineLabel: 'Career Timeline',
    profileFootnote:
      'Unofficial UP 2027 public opinion poll profile. Inclusion does not represent an official Chief Ministerial nomination.',
    voteForPrefix: 'Vote for',
    stepOfPrefix: 'Step',
    backBtn: 'Back',
    closeBtn: 'Close',
    step1Title: 'Sign in with Google',
    step1Subtitle:
      'Sign in once with your Google account so each account can cast one verified public vote.',
    consentLabel:
      'I understand this is an unofficial opinion poll and consent under the DPDP Act to recording my candidate choice, age, district, and Google account identifier solely to enforce one vote per account.',
    alreadyVotedTitle: 'You have already voted.',
    alreadyVotedHint:
      'Each Google account may cast only one vote in the UP 2027 poll.',
    useDifferentGoogleBtn: 'Use a different Google account',
    googleUnconfiguredTitle: 'Google Sign-In is not configured yet',
    googleUnconfiguredBody:
      'Add a valid Google OAuth Client ID (VITE_GOOGLE_CLIENT_ID / GOOGLE_CLIENT_ID) to enable live Google-verified voting.',
    verifyingGoogle: 'Verifying Google account…',
    step2Title: 'Select Age',
    step2Subtitle: 'Choose your age (18–99) to record demographic distribution.',
    ageUnit: 'years',
    nextBtn: 'Next',
    step3Title: 'Select District',
    step3Subtitle: 'Choose one of the 75 districts of Uttar Pradesh.',
    searchDistrictPlaceholder: 'Search any UP district or region…',
    noDistrictsFound: 'No Uttar Pradesh district matches that search.',
    step4Title: 'Confirm Vote',
    step4Subtitle: 'Review your selection before casting your verified vote.',
    summaryCandidate: 'Candidate',
    summaryAge: 'Age',
    summaryDistrict: 'District',
    castVoteBtn: 'Cast vote',
    submittingVoteBtn: 'Recording vote…',
    voteRecordedTitle: 'Vote recorded',
    voteRecordedBody:
      'Thank you for participating in Janmat UP 2027. Standings update automatically.',
    sharePollBtn: 'Share poll',
    linkCopiedToast: 'Link copied',
    doneBtn: 'Done',
    districtResultsTitle: 'District Results',
    districtSummaryTitle: 'Districts Led by Party (Demo + Verified)',
    districtSummaryNote:
      'Simulated distribution of the 1,00,000 baseline votes across all 75 districts (demo statistics), shown alongside actual verified votes.',
    districtSummaryEmpty:
      'District party lead totals appear once at least one district reaches 50 votes.',
    districtsLedUnit: 'districts',
    sortAZ: 'A–Z',
    sortMostVotes: 'Most votes',
    regionAll: 'All',
    notEnoughVotesYet: 'Not enough votes yet',
    verifiedVotesLabel: 'verified',
    simulatedVotesLabel: 'simulated baseline',
    simulatedShort: 'Sim',
    verifiedShort: 'Verified',
    districtDetailDisclaimer:
      'Includes simulated/demo district allocations derived from the 1,00,000 baseline votes alongside actual verified voter submissions. Not an official result.',
    districtCandidateBreakdown: 'Candidate Breakdown',
    howItWorksTitle: 'How It Works',
    howItWorksStep1Title: 'Choose a Leader',
    howItWorksStep1Body:
      'Review neutral profiles and select your preferred Chief Ministerial choice.',
    howItWorksStep2Title: 'Google Verification',
    howItWorksStep2Body:
      'One Google-verified public vote per account is enforced across all 75 districts.',
    howItWorksStep3Title: 'District & Live Tally',
    howItWorksStep3Body:
      'Select your age and Uttar Pradesh district to update the live standings.',
  },
  hi: {
    monogram: 'ज',
    brandName: 'जनमत',
    brandSubtitle: 'यूपी 2027 · जनता की पसंद',
    menuOpenLabel: 'नेविगेशन मेनू खोलें',
    menuLeaderboard: 'लीडरबोर्ड',
    menuDistrictResults: 'ज़िलावार परिणाम',
    menuAbout: 'परिचय',
    menuContact: 'संपर्क',
    menuPrivacy: 'गोपनीयता',
    menuTerms: 'नियम व शर्तें',
    menuInstallPwa: 'जनमत को होम स्क्रीन पर जोड़ें',
    menuIosInstallPwa: 'iPhone / iPad पर जनमत इंस्टॉल करें',
    iosInstallTitle: 'जनमत को होम स्क्रीन पर जोड़ें',
    iosInstallStep1: '1. Safari टूलबार में Share आइकन पर टैप करें।',
    iosInstallStep2: '2. नीचे स्क्रॉल करें और "Add to Home Screen" चुनें।',
    iosInstallClose: 'ठीक है',
    liveBadge: 'लाइव',
    pollOpenUpdated: 'मतदान जारी · अपडेट',
    offlineRetrying: 'ऑफ़लाइन · पुनः प्रयास',
    heroTitlePrefix: '',
    heroTitleHighlight: 'उत्तर प्रदेश',
    heroTitleSuffix: ' का नेतृत्व कौन करे?',
    heroSubtext: 'सभी 75 ज़िलों में प्रति Google खाते एक सत्यापित सार्वजनिक मत।',
    heroCta: 'लाइव लीडरबोर्ड देखें ↓',
    sessionVotedBadge: 'आपने इस सत्र में वोट दिया',
    profileBtn: 'प्रोफ़ाइल',
    voteBtn: 'वोट दें',
    votesWord: 'मत',
    footerDisclaimer:
      'जनमत · अनौपचारिक जनमत सर्वेक्षण। यह चुनाव परिणाम या भविष्यवाणी नहीं है। कुल आँकड़ों में आधारभूत नमूना मत शामिल हैं।',
    bornLabel: 'जन्म',
    currentRoleLabel: 'वर्तमान दायित्व',
    aboutLabel: 'परिचय',
    timelineLabel: 'राजनीतिक सफ़र',
    profileFootnote:
      'अनौपचारिक यूपी 2027 जनमत प्रोफ़ाइल। सूची में शामिल होना किसी आधिकारिक मुख्यमंत्री नामांकन का संकेत नहीं है।',
    voteForPrefix: 'वोट दें:',
    stepOfPrefix: 'चरण',
    backBtn: 'वापस',
    closeBtn: 'बंद करें',
    step1Title: 'Google से साइन इन करें',
    step1Subtitle:
      'प्रति खाते एक सत्यापित मत सुनिश्चित करने के लिए अपने Google खाते से साइन इन करें।',
    consentLabel:
      'मैं समझता/समझती हूँ कि यह एक अनौपचारिक जनमत सर्वेक्षण है और DPDP अधिनियम के तहत प्रति खाते एक मत सुनिश्चित करने हेतु अपनी पसंद, आयु, ज़िला और Google खाता पहचान दर्ज करने की सहमति देता/देती हूँ।',
    alreadyVotedTitle: 'आप पहले ही वोट दे चुके हैं।',
    alreadyVotedHint:
      'यूपी 2027 जनमत में प्रत्येक Google खाते से केवल एक ही वोट दिया जा सकता है।',
    useDifferentGoogleBtn: 'किसी अन्य Google खाते से साइन इन करें',
    googleUnconfiguredTitle: 'Google साइन-इन अभी कॉन्फ़िगर नहीं है',
    googleUnconfiguredBody:
      'लाइव Google-सत्यापित मतदान सक्षम करने के लिए मान्य Google OAuth Client ID जोड़ें।',
    verifyingGoogle: 'Google खाते की पुष्टि हो रही है…',
    step2Title: 'आयु चुनें',
    step2Subtitle: 'जनसांख्यिकीय विवरण के लिए अपनी आयु (18–99) चुनें।',
    ageUnit: 'वर्ष',
    nextBtn: 'आगे बढ़ें',
    step3Title: 'ज़िला चुनें',
    step3Subtitle: 'उत्तर प्रदेश के 75 ज़िलों में से अपना ज़िला चुनें।',
    searchDistrictPlaceholder: 'ज़िला या क्षेत्र खोजें…',
    noDistrictsFound: 'इस खोज से मेल खाने वाला कोई यूपी ज़िला नहीं मिला।',
    step4Title: 'मत की पुष्टि करें',
    step4Subtitle: 'अपना सत्यापित मत दर्ज करने से पहले विवरण जाँच लें।',
    summaryCandidate: 'उम्मीदवार',
    summaryAge: 'आयु',
    summaryDistrict: 'ज़िला',
    castVoteBtn: 'वोट दर्ज करें',
    submittingVoteBtn: 'मत दर्ज हो रहा है…',
    voteRecordedTitle: 'मत दर्ज हो गया',
    voteRecordedBody:
      'जनमत यूपी 2027 में भाग लेने के लिए धन्यवाद। परिणाम स्वतः अपडेट होते रहते हैं।',
    sharePollBtn: 'जनमत साझा करें',
    linkCopiedToast: 'लिंक कॉपी हो गया',
    doneBtn: 'पूर्ण',
    districtResultsTitle: 'ज़िलावार परिणाम',
    districtSummaryTitle: 'पार्टी के अनुसार अग्रणी ज़िले (डेमो + सत्यापित)',
    districtSummaryNote:
      'सभी 75 ज़िलों में 1,00,000 आधारभूत मतों का सिमुलेटेड/डेमो वितरण, वास्तविक सत्यापित मतों के साथ अलग से दर्शाया गया है।',
    districtSummaryEmpty:
      'कम से कम एक ज़िले में 50 मत पूरे होने पर पार्टीवार बढ़त यहाँ दिखेगी।',
    districtsLedUnit: 'ज़िले',
    sortAZ: 'क–ज्ञ / A–Z',
    sortMostVotes: 'सर्वाधिक मत',
    regionAll: 'सभी',
    notEnoughVotesYet: 'अभी पर्याप्त मत नहीं',
    verifiedVotesLabel: 'सत्यापित',
    simulatedVotesLabel: 'सिमुलेटेड आधारभूत',
    simulatedShort: 'डेमो',
    verifiedShort: 'सत्यापित',
    districtDetailDisclaimer:
      'इन आँकड़ों में 1,00,000 आधारभूत मतों का सिमुलेटेड/डेमो ज़िलावार वितरण और वास्तविक सत्यापित मत शामिल हैं। यह आधिकारिक चुनाव परिणाम नहीं है।',
    districtCandidateBreakdown: 'उम्मीदवारवार विभाजन',
    howItWorksTitle: 'मतदान प्रक्रिया',
    howItWorksStep1Title: 'नेतृत्व चुनें',
    howItWorksStep1Body:
      'उम्मीदवारों की निष्पक्ष प्रोफ़ाइल देखें और अपनी पसंद के नाम पर वोट चुनें।',
    howItWorksStep2Title: 'Google सत्यापन',
    howItWorksStep2Body:
      'सभी 75 ज़िलों में प्रति Google खाते केवल एक सत्यापित सार्वजनिक मत मान्य है।',
    howItWorksStep3Title: 'ज़िलावार व लाइव आँकड़े',
    howItWorksStep3Body:
      'अपनी आयु और उत्तर प्रदेश का ज़िला चुनकर लाइव परिणामों में जुड़ें।',
  },
};
