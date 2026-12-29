import { AppConstants } from '@/core/constants/appConstants';
import type { Dream } from '@/domain/models';

/**
 * Presentation-only sample dreams used in mock mode.
 * These fixtures are kept in memory and are never written to SQLite or Supabase.
 */
export function createDemoDreams(now: Date = new Date()): Dream[] {
  const samples: Array<{
    id: string;
    title: string;
    content: string;
    mood: Dream['mood'];
    daysAgo: number;
    isFavorite: boolean;
  }> = [
    {
      id: 'demo-dream-ocean',
      title: 'Sessiz denizin üzerindeki ışıklar',
      content: 'Kıyıda yürürken denizin üzerinde küçük ışıklar gördüm. Su çok sakindi ve uzakta tanıdık bir evin penceresi parlıyordu. Uyandığımda içimde huzurlu bir merak vardı.',
      mood: 'calm',
      daysAgo: 0,
      isFavorite: true,
    },
    {
      id: 'demo-dream-station',
      title: 'Sonu görünmeyen tren istasyonu',
      content: 'Kalabalık bir istasyondaydım. Herkes bir yere yetişmeye çalışıyordu ama ben hangi trene bineceğimi biliyordum. Bir süre bekledikten sonra acele etmemem gerektiğini hissettim.',
      mood: 'reflective',
      daysAgo: 1,
      isFavorite: false,
    },
    {
      id: 'demo-dream-flight',
      title: 'Bulutların üzerinde uçmak',
      content: 'Şehrin üzerinden çok alçaktan uçmaya başladım, sonra yavaşça bulutların üstüne çıktım. Aşağıdaki sesler kayboldu ve kendimi özgür hissettim.',
      mood: 'joyful',
      daysAgo: 2,
      isFavorite: true,
    },
    {
      id: 'demo-dream-forest',
      title: 'Ormanın içindeki eski kapı',
      content: 'Ağaçların arasında tek başına duran ahşap bir kapı buldum. Kapıyı açınca başka bir yere değil, çocukluğumdan bir bahçeye çıktım. Hem tanıdık hem de yabancı geliyordu.',
      mood: 'curious',
      daysAgo: 4,
      isFavorite: false,
    },
    {
      id: 'demo-dream-chase',
      title: 'Yağmurda kaybolan sokaklar',
      content: 'Yağmurlu sokaklarda bir yere yetişmeye çalışıyordum. Sokaklar sürekli değişiyor, tabelaları okuyamıyordum. Sonunda durup etrafı izlediğimde telaşım azaldı.',
      mood: 'anxious',
      daysAgo: 5,
      isFavorite: false,
    },
    {
      id: 'demo-dream-birds',
      title: 'Pencereden içeri giren kuşlar',
      content: 'Açık pencereden birkaç beyaz kuş içeri girdi. Hiç korkmadım; odanın içinde daireler çizerek uçtular ve sonra birlikte gökyüzüne döndüler.',
      mood: 'mysterious',
      daysAgo: 6,
      isFavorite: true,
    },
  ];

  return samples.map((sample) => {
    const createdAt = new Date(now.getTime() - sample.daysAgo * 24 * 60 * 60 * 1000);
    return {
      id: sample.id,
      userId: AppConstants.defaults.localUserId,
      title: sample.title,
      content: sample.content,
      mood: sample.mood,
      createdAt: createdAt.toISOString(),
      updatedAt: createdAt.toISOString(),
      isFavorite: sample.isFavorite,
    };
  });
}
