import type { ContentSource } from '@/domain/models/contentModels';

export const CONTENT_LAST_REVIEWED_AT = '2026-12-27';

export const SYMBOLIC_INTERPRETATION_DISCLAIMER =
  'Bu bölümdeki açıklamalar kültürel ve öznel sembolik bakış açılarıdır; bilimsel gerçek, kehanet, tıbbi veya psikolojik teşhis niteliği taşımaz.';

export const SLEEP_SOURCES = {
  ninds: {
    id: 'src-ninds-sleep',
    title: 'Brain Basics: Understanding Sleep',
    organization: 'NINDS (ABD Ulusal Nörolojik Bozukluklar ve İnme Enstitüsü / NIH)',
    url: 'https://www.ninds.nih.gov/health-information/public-education/brain-basics/brain-basics-understanding-sleep',
    type: 'scientific',
  },
  medlinePlus: {
    id: 'src-medlineplus-sleep',
    title: 'Healthy Sleep',
    organization: 'MedlinePlus (ABD Ulusal Tıp Kütüphanesi / NIH)',
    url: 'https://medlineplus.gov/healthysleep.html',
    type: 'scientific',
  },
  aasmNightmares: {
    id: 'src-aasm-nightmares',
    title: 'Nightmares',
    organization: 'American Academy of Sleep Medicine (SleepEducation.org)',
    url: 'https://sleepeducation.org/sleep-disorders/nightmares/',
    type: 'scientific',
  },
  aasmDreams: {
    id: 'src-aasm-sleep',
    title: 'Sleep & Dreams Overview',
    organization: 'American Academy of Sleep Medicine (SleepEducation.org)',
    url: 'https://sleepeducation.org/',
    type: 'scientific',
  },
  sleepFoundationDreams: {
    id: 'src-sf-dreams',
    title: 'Dreams: Why We Dream & What They Mean',
    organization: 'Sleep Foundation',
    url: 'https://www.sleepfoundation.org/dreams',
    type: 'reference',
  },
  sleepHealthFoundation: {
    id: 'src-shf-dreams',
    title: 'Dreaming and Sleep',
    organization: 'Sleep Health Foundation',
    url: 'https://www.sleephealthfoundation.org.au/',
    type: 'reference',
  },
} satisfies Record<string, ContentSource>;
