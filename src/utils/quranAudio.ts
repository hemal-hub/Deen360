export type ReciterId = 'alafasy' | 'husary' | 'abdulbasit';

export interface ReciterInfo {
  id: ReciterId;
  nameEn: string;
  nameBn: string;
  everyAyahFolder: string;
}

export const QURAN_RECITERS: ReciterInfo[] = [
  {
    id: 'alafasy',
    nameEn: 'Mishary Rashid Alafasy',
    nameBn: 'মিশারি রশিদ আল-আফাসি',
    everyAyahFolder: 'Alafasy_128kbps',
  },
  {
    id: 'husary',
    nameEn: 'Mahmoud Khalil Al-Husary',
    nameBn: 'মাহমুদ খলিল আল-হুসারি',
    everyAyahFolder: 'Husary_128kbps',
  },
  {
    id: 'abdulbasit',
    nameEn: 'Abdul Basit (Murattal)',
    nameBn: 'আবদুল বাসিত (মুরাত্তাল)',
    everyAyahFolder: 'Abdul_Basit_Murattal_192kbps',
  },
];

export function pad3(num: number): string {
  return String(Math.max(0, Math.floor(num))).padStart(3, '0');
}

export function getDirectQuranAudioUrl(
  reciter: ReciterId,
  surahNumber: number,
  ayahNumber: number
): string {
  const info = QURAN_RECITERS.find((r) => r.id === reciter) ?? QURAN_RECITERS[0];
  return `https://everyayah.com/data/${info.everyAyahFolder}/${pad3(surahNumber)}${pad3(ayahNumber)}.mp3`;
}

export function getProxyQuranAudioUrl(
  reciter: ReciterId,
  surahNumber: number,
  ayahNumber: number
): string {
  return `/api/quran-audio/${reciter}/${surahNumber}/${ayahNumber}`;
}

export function getQuranAudioUrl(
  reciter: ReciterId,
  surahNumber: number,
  ayahNumber: number
): string {
  return getProxyQuranAudioUrl(reciter, surahNumber, ayahNumber);
}
