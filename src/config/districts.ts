import type { Language } from './candidates';

export type UpRegion =
  | 'Paschim UP'
  | 'Rohilkhand'
  | 'Braj'
  | 'Awadh'
  | 'Bundelkhand'
  | 'Purvanchal';

export const UP_REGIONS: UpRegion[] = [
  'Paschim UP',
  'Rohilkhand',
  'Braj',
  'Awadh',
  'Bundelkhand',
  'Purvanchal',
];

export const REGION_LABELS: Record<UpRegion, Record<Language, string>> = {
  'Paschim UP': { en: 'Paschim UP', hi: 'पश्चिम यूपी' },
  Rohilkhand: { en: 'Rohilkhand', hi: 'रुहेलखंड' },
  Braj: { en: 'Braj', hi: 'ब्रज' },
  Awadh: { en: 'Awadh', hi: 'अवध' },
  Bundelkhand: { en: 'Bundelkhand', hi: 'बुंदेलखंड' },
  Purvanchal: { en: 'Purvanchal', hi: 'पूर्वांचल' },
};

export interface DistrictConfig {
  slug: string;
  name: Record<Language, string>;
  region: UpRegion;
}

export const UP_DISTRICTS: DistrictConfig[] = [
  // Paschim UP (11)
  { slug: 'saharanpur', name: { en: 'Saharanpur', hi: 'सहारनपुर' }, region: 'Paschim UP' },
  { slug: 'shamli', name: { en: 'Shamli', hi: 'शामली' }, region: 'Paschim UP' },
  { slug: 'muzaffarnagar', name: { en: 'Muzaffarnagar', hi: 'मुज़फ़्फ़रनगर' }, region: 'Paschim UP' },
  { slug: 'baghpat', name: { en: 'Baghpat', hi: 'बागपत' }, region: 'Paschim UP' },
  { slug: 'meerut', name: { en: 'Meerut', hi: 'मेरठ' }, region: 'Paschim UP' },
  { slug: 'ghaziabad', name: { en: 'Ghaziabad', hi: 'ग़ाज़ियाबाद' }, region: 'Paschim UP' },
  { slug: 'hapur', name: { en: 'Hapur', hi: 'हापुड़' }, region: 'Paschim UP' },
  { slug: 'gautam-buddha-nagar', name: { en: 'Gautam Buddha Nagar', hi: 'गौतम बुद्ध नगर' }, region: 'Paschim UP' },
  { slug: 'bulandshahr', name: { en: 'Bulandshahr', hi: 'बुलंदशहर' }, region: 'Paschim UP' },
  { slug: 'bijnor', name: { en: 'Bijnor', hi: 'बिजनौर' }, region: 'Paschim UP' },
  { slug: 'amroha', name: { en: 'Amroha', hi: 'अमरोहा' }, region: 'Paschim UP' },

  // Rohilkhand (7)
  { slug: 'moradabad', name: { en: 'Moradabad', hi: 'मुरादाबाद' }, region: 'Rohilkhand' },
  { slug: 'rampur', name: { en: 'Rampur', hi: 'रामपुर' }, region: 'Rohilkhand' },
  { slug: 'sambhal', name: { en: 'Sambhal', hi: 'संभल' }, region: 'Rohilkhand' },
  { slug: 'bareilly', name: { en: 'Bareilly', hi: 'बरेली' }, region: 'Rohilkhand' },
  { slug: 'budaun', name: { en: 'Budaun', hi: 'बदायूँ' }, region: 'Rohilkhand' },
  { slug: 'pilibhit', name: { en: 'Pilibhit', hi: 'पीलीभीत' }, region: 'Rohilkhand' },
  { slug: 'shahjahanpur', name: { en: 'Shahjahanpur', hi: 'शाहजहाँपुर' }, region: 'Rohilkhand' },

  // Braj (11)
  { slug: 'aligarh', name: { en: 'Aligarh', hi: 'अलीगढ़' }, region: 'Braj' },
  { slug: 'hathras', name: { en: 'Hathras', hi: 'हाथरस' }, region: 'Braj' },
  { slug: 'kasganj', name: { en: 'Kasganj', hi: 'कासगंज' }, region: 'Braj' },
  { slug: 'etah', name: { en: 'Etah', hi: 'एटा' }, region: 'Braj' },
  { slug: 'mathura', name: { en: 'Mathura', hi: 'मथुरा' }, region: 'Braj' },
  { slug: 'agra', name: { en: 'Agra', hi: 'आगरा' }, region: 'Braj' },
  { slug: 'firozabad', name: { en: 'Firozabad', hi: 'फ़िरोज़ाबाद' }, region: 'Braj' },
  { slug: 'mainpuri', name: { en: 'Mainpuri', hi: 'मैनपुरी' }, region: 'Braj' },
  { slug: 'farrukhabad', name: { en: 'Farrukhabad', hi: 'फ़र्रुख़ाबाद' }, region: 'Braj' },
  { slug: 'etawah', name: { en: 'Etawah', hi: 'इटावा' }, region: 'Braj' },
  { slug: 'auraiya', name: { en: 'Auraiya', hi: 'औरैया' }, region: 'Braj' },

  // Awadh (18)
  { slug: 'lucknow', name: { en: 'Lucknow', hi: 'लखनऊ' }, region: 'Awadh' },
  { slug: 'unnao', name: { en: 'Unnao', hi: 'उन्नाव' }, region: 'Awadh' },
  { slug: 'hardoi', name: { en: 'Hardoi', hi: 'हरदोई' }, region: 'Awadh' },
  { slug: 'sitapur', name: { en: 'Sitapur', hi: 'सीतापुर' }, region: 'Awadh' },
  { slug: 'lakhimpur-kheri', name: { en: 'Lakhimpur Kheri', hi: 'लखीमपुर खीरी' }, region: 'Awadh' },
  { slug: 'rae-bareli', name: { en: 'Rae Bareli', hi: 'रायबरेली' }, region: 'Awadh' },
  { slug: 'amethi', name: { en: 'Amethi', hi: 'अमेठी' }, region: 'Awadh' },
  { slug: 'barabanki', name: { en: 'Barabanki', hi: 'बाराबंकी' }, region: 'Awadh' },
  { slug: 'ayodhya', name: { en: 'Ayodhya', hi: 'अयोध्या' }, region: 'Awadh' },
  { slug: 'sultanpur', name: { en: 'Sultanpur', hi: 'सुल्तानपुर' }, region: 'Awadh' },
  { slug: 'ambedkar-nagar', name: { en: 'Ambedkar Nagar', hi: 'अंबेडकर नगर' }, region: 'Awadh' },
  { slug: 'gonda', name: { en: 'Gonda', hi: 'गोंडा' }, region: 'Awadh' },
  { slug: 'bahraich', name: { en: 'Bahraich', hi: 'बहराइच' }, region: 'Awadh' },
  { slug: 'balrampur', name: { en: 'Balrampur', hi: 'बलरामपुर' }, region: 'Awadh' },
  { slug: 'shravasti', name: { en: 'Shravasti', hi: 'श्रावस्ती' }, region: 'Awadh' },
  { slug: 'kanpur-nagar', name: { en: 'Kanpur Nagar', hi: 'कानपुर नगर' }, region: 'Awadh' },
  { slug: 'kanpur-dehat', name: { en: 'Kanpur Dehat', hi: 'कानपुर देहात' }, region: 'Awadh' },
  { slug: 'kannauj', name: { en: 'Kannauj', hi: 'कन्नौज' }, region: 'Awadh' },

  // Bundelkhand (7)
  { slug: 'jhansi', name: { en: 'Jhansi', hi: 'झाँसी' }, region: 'Bundelkhand' },
  { slug: 'jalaun', name: { en: 'Jalaun', hi: 'जालौन' }, region: 'Bundelkhand' },
  { slug: 'lalitpur', name: { en: 'Lalitpur', hi: 'ललितपुर' }, region: 'Bundelkhand' },
  { slug: 'banda', name: { en: 'Banda', hi: 'बाँदा' }, region: 'Bundelkhand' },
  { slug: 'chitrakoot', name: { en: 'Chitrakoot', hi: 'चित्रकूट' }, region: 'Bundelkhand' },
  { slug: 'hamirpur', name: { en: 'Hamirpur', hi: 'हमीरपुर' }, region: 'Bundelkhand' },
  { slug: 'mahoba', name: { en: 'Mahoba', hi: 'महोबा' }, region: 'Bundelkhand' },

  // Purvanchal (21)
  { slug: 'fatehpur', name: { en: 'Fatehpur', hi: 'फ़तेहपुर' }, region: 'Purvanchal' },
  { slug: 'pratapgarh', name: { en: 'Pratapgarh', hi: 'प्रतापगढ़' }, region: 'Purvanchal' },
  { slug: 'kaushambi', name: { en: 'Kaushambi', hi: 'कौशांबी' }, region: 'Purvanchal' },
  { slug: 'prayagraj', name: { en: 'Prayagraj', hi: 'प्रयागराज' }, region: 'Purvanchal' },
  { slug: 'varanasi', name: { en: 'Varanasi', hi: 'वाराणसी' }, region: 'Purvanchal' },
  { slug: 'chandauli', name: { en: 'Chandauli', hi: 'चंदौली' }, region: 'Purvanchal' },
  { slug: 'ghazipur', name: { en: 'Ghazipur', hi: 'ग़ाज़ीपुर' }, region: 'Purvanchal' },
  { slug: 'jaunpur', name: { en: 'Jaunpur', hi: 'जौनपुर' }, region: 'Purvanchal' },
  { slug: 'mirzapur', name: { en: 'Mirzapur', hi: 'मिर्ज़ापुर' }, region: 'Purvanchal' },
  { slug: 'bhadohi', name: { en: 'Bhadohi', hi: 'भदोही' }, region: 'Purvanchal' },
  { slug: 'sonbhadra', name: { en: 'Sonbhadra', hi: 'सोनभद्र' }, region: 'Purvanchal' },
  { slug: 'azamgarh', name: { en: 'Azamgarh', hi: 'आज़मगढ़' }, region: 'Purvanchal' },
  { slug: 'ballia', name: { en: 'Ballia', hi: 'बलिया' }, region: 'Purvanchal' },
  { slug: 'mau', name: { en: 'Mau', hi: 'मऊ' }, region: 'Purvanchal' },
  { slug: 'gorakhpur', name: { en: 'Gorakhpur', hi: 'गोरखपुर' }, region: 'Purvanchal' },
  { slug: 'deoria', name: { en: 'Deoria', hi: 'देवरिया' }, region: 'Purvanchal' },
  { slug: 'kushinagar', name: { en: 'Kushinagar', hi: 'कुशीनगर' }, region: 'Purvanchal' },
  { slug: 'maharajganj', name: { en: 'Maharajganj', hi: 'महाराजगंज' }, region: 'Purvanchal' },
  { slug: 'basti', name: { en: 'Basti', hi: 'बस्ती' }, region: 'Purvanchal' },
  { slug: 'sant-kabir-nagar', name: { en: 'Sant Kabir Nagar', hi: 'संत कबीर नगर' }, region: 'Purvanchal' },
  { slug: 'siddharthnagar', name: { en: 'Siddharthnagar', hi: 'सिद्धार्थनगर' }, region: 'Purvanchal' },
];

export const DISTRICT_BY_SLUG: Record<string, DistrictConfig> = Object.fromEntries(
  UP_DISTRICTS.map((d) => [d.slug, d]),
);
