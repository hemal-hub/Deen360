import type { DhikrPreset } from '../types';

export const DEFAULT_DHIKR_PRESETS: DhikrPreset[] = [
  {
    id: 'subhanallah',
    arabic: 'سُبْحَانَ اللَّهِ',
    transliteration: 'SubhanAllah',
    meaningEn: 'Glory be to Allah',
    meaningBn: 'আল্লাহ পবিত্র ও মহান',
    target: 33,
  },
  {
    id: 'alhamdulillah',
    arabic: 'الْحَمْدُ لِلَّهِ',
    transliteration: 'Alhamdulillah',
    meaningEn: 'All praise is due to Allah',
    meaningBn: 'সমস্ত প্রশংসা আল্লাহর জন্য',
    target: 33,
  },
  {
    id: 'allahuakbar',
    arabic: 'اللَّهُ أَكْبَرُ',
    transliteration: 'Allahu Akbar',
    meaningEn: 'Allah is the Greatest',
    meaningBn: 'আল্লাহ সর্বশ্রেষ্ঠ',
    target: 34,
  },
  {
    id: 'astaghfirullah',
    arabic: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ',
    transliteration: 'Astaghfirullah al-Azim',
    meaningEn: 'I seek forgiveness from Allah, the Almighty',
    meaningBn: 'আমি মহান আল্লাহর কাছে ক্ষমা প্রার্থনা করছি',
    target: 100,
  },
  {
    id: 'tahlil',
    arabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',
    transliteration: 'La ilaha illallahu wahdahu la sharika lah',
    meaningEn: 'There is no deity worthy of worship except Allah alone',
    meaningBn: 'আল্লাহ ব্যতীত কোনো উপাস্য নেই, তিনি একক, তাঁর কোনো শরিক নেই',
    target: 100,
  },
  {
    id: 'salawat',
    arabic: 'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ',
    transliteration: 'Allahumma salli ala Muhammad',
    meaningEn: 'O Allah, send peace and blessings upon Prophet Muhammad',
    meaningBn: 'হে আল্লাহ, মুহাম্মদ (সা.) ও তাঁর পরিবারের উপর রহমত বর্ষণ করুন',
    target: 100,
  },
];

export interface RamadanDua {
  id: string;
  titleEn: string;
  titleBn: string;
  arabic: string;
  transliteration: string;
  english: string;
  bengali: string;
}

export const RAMADAN_DUAS: RamadanDua[] = [
  {
    id: 'suhoor',
    titleEn: 'Intention for Fasting (Suhoor)',
    titleBn: 'রোজার নিয়ত (সেহরি)',
    arabic: 'وَبِصَوْمِ غَدٍ نَّوَيْتُ مِنْ شَهْرِ رَمَضَانَ',
    transliteration: 'Wa bi-sawmi ghadin nawaytu min shahri Ramadan',
    english: 'I intend to keep the fast for tomorrow in the blessed month of Ramadan.',
    bengali: 'আমি আগামীকাল পবিত্র রমজান মাসের রোজা রাখার নিয়ত করছি।',
  },
  {
    id: 'iftar',
    titleEn: 'Dua at Breaking Fast (Iftar)',
    titleBn: 'ইফতারের সুন্নাহ দোয়া',
    arabic: 'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الأَجْرُ إِنْ شَاءَ اللَّهُ',
    transliteration: 'Dhahaba az-zama’u wabtallatil-‘uruqu wa thabatal-ajru in sha’Allah',
    english:
      'The thirst has gone, the veins are moistened, and the reward is confirmed, if Allah wills.',
    bengali:
      'পিপাসা দূর হয়েছে, শিরা-উপশিরা সিক্ত হয়েছে এবং ইনশাআল্লাহ সওয়াব নির্ধারিত হয়েছে।',
  },
  {
    id: 'laylatul-qadr',
    titleEn: 'Dua for Laylatul Qadr',
    titleBn: 'লাইলাতুল কদরের দোয়া',
    arabic: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
    transliteration: 'Allahumma innaka ‘Afuwwun tuhibbul-‘afwa fa‘fu ‘anni',
    english: 'O Allah, You are Most Forgiving, and You love forgiveness; so forgive me.',
    bengali: 'হে আল্লাহ, আপনি পরম ক্ষমাশীল এবং ক্ষমা করতে ভালোবাসেন; অতএব আমাকে ক্ষমা করে দিন।',
  },
];

export interface IslamicEvent {
  hijriMonth: number;
  hijriDay: number;
  nameEn: string;
  nameBn: string;
  noteEn: string;
  noteBn: string;
}

export const ISLAMIC_EVENTS: IslamicEvent[] = [
  {
    hijriMonth: 1,
    hijriDay: 1,
    nameEn: 'Islamic New Year',
    nameBn: 'হিজরি নববর্ষ',
    noteEn: 'First day of Muharram',
    noteBn: 'মুহাররম মাসের প্রথম দিন',
  },
  {
    hijriMonth: 1,
    hijriDay: 10,
    nameEn: 'Day of Ashura',
    nameBn: 'পবিত্র আশুরা',
    noteEn: 'Recommended Sunnah fast (9th & 10th Muharram)',
    noteBn: 'সুন্নাহ রোজার মহিমান্বিত দিন',
  },
  {
    hijriMonth: 7,
    hijriDay: 27,
    nameEn: 'Isra & Mi’raj',
    nameBn: 'শবে মেরাজ',
    noteEn: 'The Night Journey and Ascension',
    noteBn: 'নবীজীর (সা.) মেরাজ রজনী',
  },
  {
    hijriMonth: 8,
    hijriDay: 15,
    nameEn: 'Mid-Shaban (Laylat al-Bara’ah)',
    nameBn: 'শবে বরাত',
    noteEn: '15th of Shaban, preparing for Ramadan',
    noteBn: '১৫ই শাবান, রমজানের প্রস্তুতির রজনী',
  },
  {
    hijriMonth: 9,
    hijriDay: 1,
    nameEn: 'First Day of Ramadan',
    nameBn: 'রমজানের প্রথম দিন',
    noteEn: 'Month of fasting, Quran, and mercy',
    noteBn: 'সিয়াম, কুরআন ও রহমতের মাস',
  },
  {
    hijriMonth: 9,
    hijriDay: 27,
    nameEn: 'Laylatul Qadr (Observed)',
    nameBn: 'লাইলাতুল কদর',
    noteEn: 'Seek in the odd nights of the last ten days',
    noteBn: 'শেষ দশকের বিজোড় রাতগুলোতে অনুসন্ধানীয়',
  },
  {
    hijriMonth: 10,
    hijriDay: 1,
    nameEn: 'Eid al-Fitr',
    nameBn: 'ঈদুল ফিতর',
    noteEn: 'Festival of gratitude after Ramadan',
    noteBn: 'রমজান শেষে আনন্দ ও কৃতজ্ঞতার উৎসব',
  },
  {
    hijriMonth: 12,
    hijriDay: 9,
    nameEn: 'Day of Arafah',
    nameBn: 'আরাফার দিন',
    noteEn: 'Virtuous day of fasting and heartfelt dua',
    noteBn: 'রোজা ও দোয়ার শ্রেষ্ঠ দিন',
  },
  {
    hijriMonth: 12,
    hijriDay: 10,
    nameEn: 'Eid al-Adha',
    nameBn: 'ঈদুল আজহা',
    noteEn: 'Festival of Sacrifice and Hajj',
    noteBn: 'কোরবানি ও ত্যাগের মহিমান্বিত উৎসব',
  },
];

export const AI_SUGGESTED_PROMPTS = {
  en: [
    'What are the virtues of Surah Al-Mulk before sleep?',
    'Explain the difference between Standard and Hanafi Asr times.',
    'Share an authentic morning adhkar routine with brief meanings.',
    'How can I build consistency in Fajr prayer?',
  ],
  bn: [
    'ঘুমানোর আগে সূরা মুলক তিলাওয়াতের ফজিলত কী?',
    'সকাল ও সন্ধ্যার সহীহ মাসনূন জিকিরগুলো কী কী?',
    'নামাজে খুশু বা মনোযোগ বাড়ানোর উপায় কী?',
    'রমজানে কুরআন খতম করার একটি সহজ রুটিন দিন।',
  ],
};
