import type { SleepScienceArticle } from '@/domain/models/contentModels';
import { CONTENT_LAST_REVIEWED_AT, SLEEP_SOURCES } from './sources';

export const SLEEP_SCIENCE_ARTICLES: SleepScienceArticle[] = [
  {
    id: 'sci-rem-nrem',
    slug: 'rem-ve-nrem-uykusu',
    title: 'REM ve NREM Uykusu',
    summary:
      'Uyku iki ana duruma ayrılır: NREM (sessiz/derin onarım) ve REM (hızlı göz hareketleri ve canlı rüyalar).',
    bodyParagraphs: [
      'İnsan uykusu tekdüze bir dinlenme hâli değildir; gece boyunca NREM (Non-Rapid Eye Movement) ve REM (Rapid Eye Movement) adı verilen iki farklı fizyolojik durum arasında sürekli geçiş yapılır.',
      'NREM uykusu üç evreden oluşur: N1 uyanıklıkla uyku arasındaki hafif geçiş evresidir, N2 kalp atışı ve solunumun yavaşladığı orta derinlikteki uykudur, N3 ise fiziksel onarım ve bağışıklık süreçleri açısından kritik olan derin uykudur.',
      'REM uykusu sırasında beyin aktivitesi belirgin biçimde artar ve uyanıklık dönemine benzer dalgalar görülür. Gözler kapalı kapaklar altında hızla hareket eder; en canlı ve hikâye bütünlüğü taşıyan rüyalar çoğunlukla bu evrede oluşur. Bu sırada büyük istemli kaslar geçici olarak gevşer (kas atonisi) ve bu sayede rüyalar fiziksel olarak hareketle oynanmaz.',
    ],
    keyTakeaways: [
      'NREM uykusu fiziksel dinlenme ve derin onarım için temeldir.',
      'REM uykusu yetişkin uykusunun yaklaşık %20–25’ini oluşturur.',
      'REM sırasındaki geçici kas gevşemesi, rüyaları fiziksel olarak canlandırmayı önler.',
    ],
    tags: ['rem', 'nrem', 'evreler', 'kas atonisi', 'uyku'],
    contentKind: 'science',
    sources: [SLEEP_SOURCES.ninds, SLEEP_SOURCES.sleepHealthFoundation],
    lastReviewedAt: CONTENT_LAST_REVIEWED_AT,
  },
  {
    id: 'sci-dream-formation',
    slug: 'ruyalarin-olusumu',
    title: 'Rüyaların Oluşumu',
    summary:
      'Rüyalar; beyin sapı, talamus ve korteks arasındaki aktivitenin gün içi anılar ve duygularla birleşmesiyle ortaya çıkar.',
    bodyParagraphs: [
      'Uyku bilimi araştırmaları, rüyaların beynin uyku sırasında tamamen kapanmadığının güçlü bir göstergesi olduğunu ortaya koyar. Özellikle REM uykusunda talamus, görsel ve işitsel duyusal imgeleri beyin kabuğuna (korteks) ileterek canlı sahnelerin algılanmasını sağlar.',
      'Mantıklı düşünme, eleştirel değerlendirme ve zaman algısından sorumlu prefrontal korteksin aktivitesi REM uykusunda belirgin şekilde azalır. Bu durum, rüyaların neden zaman zaman gerçek dışı, kopuk ya da sembolik görüntüler içerdiğini açıklamaya yardımcı olur.',
      'Tek bir kesin teori olmasa da rüyaların; yakın tarihli deneyimlerin, uzun süreli anıların ve duygusal önceliklerin uyku sırasında yeniden işlenmesiyle şekillendiği kabul edilir.',
    ],
    keyTakeaways: [
      'Duyusal bölgeler aktifken mantık merkezleri (prefrontal korteks) daha pasiftir.',
      'Rüyalar günlük yaşam izleri ve eski anıların birleşiminden beslenir.',
      'Neden rüya gördüğümüze dair birden fazla bilimsel hipotez birlikte değerlendirilir.',
    ],
    tags: ['oluşum', 'beyin', 'korteks', 'prefrontal', 'nörobilim'],
    contentKind: 'science',
    sources: [SLEEP_SOURCES.sleepFoundationDreams, SLEEP_SOURCES.sleepHealthFoundation],
    lastReviewedAt: CONTENT_LAST_REVIEWED_AT,
  },
  {
    id: 'sci-dream-recall',
    slug: 'ruyalari-hatirlama-ve-unutma',
    title: 'Rüyaları Hatırlama ve Unutma',
    summary:
      'Rüyaların çoğu uyandıktan dakikalar içinde silinir; uyanma zamanı ve gece içi bölünmeler hatırlamayı doğrudan etkiler.',
    bodyParagraphs: [
      'İnsanlar gece boyunca birden fazla rüya görür ancak sabah uyandığında bunların büyük bölümünü hatırlamaz. Bunun başlıca nedenlerinden biri, REM uykusundan uyanıklığa geçerken kısa süreli belleğin uzun süreli belleğe aktarılmasını destekleyen kimyasal dengenin henüz uyanıklık düzeyine ulaşmamış olmasıdır.',
      'Bir rüyanın tam ortasında veya REM evresinin hemen sonunda uyanan kişiler rüyalarını çok daha net hatırlar. Gece sık uyanan bireylerde rüya hatırlama sıklığının daha yüksek olması da bu geçişlerle ilişkilidir.',
      'Uyandıktan sonraki ilk dakikalarda rüyayı kısa notlarla kaydetmek, unutma gerçekleşmeden önce bellekteki izi güçlendirmeye yardımcı olabilir.',
    ],
    keyTakeaways: [
      'REM evresine yakın uyanmak hatırlama olasılığını artırır.',
      'İlk dakikalarda kısa not almak rüya günlüğü alışkanlığını destekler.',
      'Rüya hatırlamamak, hiç rüya görmediğiniz anlamına gelmez.',
    ],
    tags: ['hatırlama', 'unutma', 'uyanma', 'günlük', 'bellek'],
    contentKind: 'science',
    sources: [SLEEP_SOURCES.sleepFoundationDreams, SLEEP_SOURCES.ninds],
    lastReviewedAt: CONTENT_LAST_REVIEWED_AT,
  },
  {
    id: 'sci-emotions-dreams',
    slug: 'duygular-ve-ruyalar',
    title: 'Duygular ve Rüyalar',
    summary:
      'REM uykusu, gün içindeki duygusal deneyimlerin daha sakin bir beyin ortamında işlenmesine katkı sağlar.',
    bodyParagraphs: [
      'Duygusal deneyimler rüyalarda en sık karşılaşılan unsurlardan biridir. Araştırmalar, REM uykusu sırasında duygularla ilişkili beyin bölgelerinin (özellikle limbik sistemin) oldukça aktif olduğunu göstermektedir.',
      'Bu evrenin ayırt edici özelliği, stresle ilişkili bazı kimyasal ileticilerin (ör. norepinefrin) seviyelerinin belirgin biçimde düşmesidir. Bu sakin biyokimyasal ortamın, gün içinde yaşanan gergin veya yoğun olayların duygusal yükünü yumuşatmaya yardımcı olabileceği düşünülmektedir.',
      'Stres, kaygı veya büyük yaşam değişiklikleri dönemlerinde rüyaların duygusal tonu da daha yoğun ve belirgin hâle gelebilir. Rüyaları bir teşhis aracı olarak değil, kendi duygularını fark etmeye yarayan bir gözlem alanı olarak görmek sağlıklıdır.',
    ],
    keyTakeaways: [
      'REM uykusu duygusal düzenleme süreçlerinde rol oynar.',
      'Yoğun stres dönemlerinde rüyaların duygusal şiddeti artabilir.',
      'Rüyalar tek başına psikolojik veya tıbbi teşhis aracı değildir.',
    ],
    tags: ['duygu', 'stres', 'kaygı', 'rem', 'düzenleme'],
    contentKind: 'science',
    sources: [SLEEP_SOURCES.ninds, SLEEP_SOURCES.aasmNightmares],
    lastReviewedAt: CONTENT_LAST_REVIEWED_AT,
  },
  {
    id: 'sci-memory-consolidation',
    slug: 'uyku-ve-hafiza',
    title: 'Uyku ve Hafıza',
    summary:
      'Uyku, gün içinde öğrenilen bilgilerin seçilip uzun süreli belleğe yerleştirilmesi sürecini destekler.',
    bodyParagraphs: [
      'Hafıza pekiştirme (memory consolidation), yeni öğrenilen bilgilerin ve deneyimlerin kalıcı hâle getirilmesi sürecidir. Hem derin NREM uykusu hem de REM uykusu bu sürecin farklı aşamalarında görev alır.',
      'Derin uyku evrelerinde beyin, gün içindeki olgusal bilgileri ve beceri öğrenimlerini düzenlerken; REM uykusu bu bilgilerin mevcut anı ağlarıyla ve duygusal bağlamla ilişkilendirilmesine destek olur.',
      'Yetersiz veya sık bölünen uyku; dikkat, odaklanma ve öğrenilenlerin hatırlanması üzerinde olumsuz etki yaratabilir. Düzenli uyku saatleri bu nedenle bilişsel sağlık açısından temel önem taşır.',
    ],
    keyTakeaways: [
      'NREM ve REM evreleri hafıza pekiştirmede birbirini tamamlar.',
      'Rüyalar, gün içi anıların yeniden örgütlenmesiyle ilişkili olabilir.',
      'Düzenli ve yeterli uyku öğrenme ve dikkat performansını destekler.',
    ],
    tags: ['hafıza', 'öğrenme', 'pekiştirme', 'nrem', 'rem'],
    contentKind: 'science',
    sources: [SLEEP_SOURCES.ninds, SLEEP_SOURCES.medlinePlus],
    lastReviewedAt: CONTENT_LAST_REVIEWED_AT,
  },
  {
    id: 'sci-nightmares',
    slug: 'kabuslar',
    title: 'Kâbuslar',
    summary:
      'Kâbus, genellikle yoğun kaygı veya tehdit hissiyle kişiyi uykudan uyandıran canlı ve rahatsız edici rüyadır.',
    bodyParagraphs: [
      'Uyku tıbbında “kötü rüya” ile “kâbus” birbirinden ayrılır: kötü rüya rahatsız edici olsa da kişiyi her zaman uyandırmaz; kâbus ise çoğunlukla tehlike, korku veya yoğun stres temasıyla uykuyu böler.',
      'REM evreleri sabaha doğru uzadığı için klasik kâbuslar en sık gecenin son üçte birinde görülür. Ancak travma sonrası stresle ilişkili kâbuslar gecenin daha erken saatlerinde ve farklı evrelerde de ortaya çıkabilir.',
      'Ara sıra kâbus görmek yaygındır. Kâbuslar çok sık yaşanıyor, uyku bütünlüğünü bozuyor ve gün içinde belirgin yorgunluk ya da sıkıntı yaratıyorsa bir uyku uzmanına veya sağlık profesyoneline danışılması önerilir.',
    ],
    keyTakeaways: [
      'Kâbus, kişiyi genellikle korku veya tehdit duygusuyla uykudan uyandırır.',
      'Çoğu kâbus gecenin son bölümündeki uzun REM dönemlerinde görülür.',
      'Sık tekrar eden ve yaşam kalitesini düşüren kâbuslarda uzman desteği önemlidir.',
    ],
    tags: ['kâbus', 'korku', 'uyku bölünmesi', 'parasomnia', 'rem'],
    contentKind: 'science',
    sources: [SLEEP_SOURCES.aasmNightmares, SLEEP_SOURCES.sleepFoundationDreams],
    lastReviewedAt: CONTENT_LAST_REVIEWED_AT,
  },
  {
    id: 'sci-recurring-dreams',
    slug: 'tekrarlayan-ruyalar',
    title: 'Tekrarlayan Rüyalar',
    summary:
      'Benzer sahne veya temaların sıkça tekrar etmesi, çözülmemiş stres veya alışılmış zihinsel kalıplarla ilişkili olabilir.',
    bodyParagraphs: [
      'Tekrarlayan rüyalar; aynı olay örgüsünün, mekânın ya da duygunun farklı gecelerde yeniden görülmesidir. Kovalanmak, düşmek veya geç kalmak gibi temalar yaygın örnekler arasındadır.',
      'Bu tür rüyalar her zaman tek bir anlama gelmez; çoğu zaman gündelik stres, belirsizlik hissi veya uyku kalitesindeki dalgalanmalarla bağlantılı olabilir.',
      'Sık tekrarlayan rahatsız edici rüyalarda uyku uzmanlarının başvurduğu kanıta dayalı yaklaşımlardan biri “İmgelem Prova Terapisi”dir (IRT). Bu yöntemde kişi rüyanın senaryosunu uyanıkken yazar, sonunu daha sakin veya nötr bir biçimde yeniden kurgular ve zihninde tekrar eder.',
    ],
    keyTakeaways: [
      'Tekrarlayan temalar stres ve günlük kaygı dönemlerinde sıklaşabilir.',
      'Her tekrarlayan rüya aynı kişisel anlama sahip değildir.',
      'Rahatsız edici tekrarlayan rüyalar için IRT gibi kanıta dayalı yöntemler bulunur.',
    ],
    tags: ['tekrarlayan', 'irt', 'stres', 'alışkanlık', 'kâbus'],
    contentKind: 'science',
    sources: [SLEEP_SOURCES.aasmNightmares, SLEEP_SOURCES.aasmDreams],
    lastReviewedAt: CONTENT_LAST_REVIEWED_AT,
  },
  {
    id: 'sci-sleep-cycles',
    slug: 'uyku-donguleri',
    title: 'Uyku Döngüleri',
    summary:
      'Sağlıklı bir yetişkin gecede yaklaşık 90–100 dakikalık 4 ila 6 uyku döngüsünden geçer.',
    bodyParagraphs: [
      'Gece uykusu boyunca beyin NREM ve REM evrelerini düzenli döngüler hâlinde tekrarlar. Ortalama bir uyku döngüsü yaklaşık 90–100 dakika sürer ve sağlıklı yetişkinler gecede genellikle 4 ila 6 döngüyü tamamlar.',
      'Gecenin ilk yarısında derin NREM (N3) uykusunun payı daha yüksektir; sabaha yaklaştıkça derin uyku kısalır ve REM dönemleri belirgin şekilde uzar. Bu yüzden sabah saatlerinde görülen rüyalar daha uzun ve hatırlanabilir olur.',
      'Uyku döngülerinin sık kesintiye uğraması; gün içi dikkat, duygusal denge ve genel sağlık üzerinde zamanla belirgin etki oluşturabilir.',
    ],
    keyTakeaways: [
      'Bir döngü ortalama 90–100 dakika sürer (gecede 4–6 döngü).',
      'İlk yarıda derin NREM, sabaha doğru ise REM uykusu daha uzundur.',
      'Kesintisiz döngüler genel zihinsel ve fiziksel sağlık için kritiktir.',
    ],
    tags: ['döngü', 'süre', '90 dakika', 'sabah', 'düzenli uyku'],
    contentKind: 'science',
    sources: [SLEEP_SOURCES.ninds, SLEEP_SOURCES.medlinePlus],
    lastReviewedAt: CONTENT_LAST_REVIEWED_AT,
  },
];
