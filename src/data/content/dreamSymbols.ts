import type { DreamSymbolEntry } from '@/domain/models/contentModels';
import {
  CONTENT_LAST_REVIEWED_AT,
  SLEEP_SOURCES,
  SYMBOLIC_INTERPRETATION_DISCLAIMER,
} from './sources';

const BASE_SYMBOL_META = {
  contentKind: 'symbol' as const,
  disclaimer: SYMBOLIC_INTERPRETATION_DISCLAIMER,
  sources: [SLEEP_SOURCES.sleepFoundationDreams, SLEEP_SOURCES.ninds],
  lastReviewedAt: CONTENT_LAST_REVIEWED_AT,
};

export const DREAM_SYMBOLS: DreamSymbolEntry[] = [
  {
    id: 'sym-su-deniz',
    slug: 'su-ve-deniz',
    term: 'Su / Deniz',
    shortSummary: 'Duygu hâli, akış ve belirsizlik hisleriyle sıkça ilişkilendirilen sembol.',
    commonThemes: ['Duygusal akış', 'Sakinlik veya fırtına', 'Bilinmeyen', 'Yenilenme'],
    possibleContexts: [
      'Durgun ve berrak su genellikle içsel sakinlik veya zihinsel netlik çağrışımı yaratabilir.',
      'Dalgalı ya da bulanık deniz, yoğun duygusal yük veya kontrol dışı gelişmeler hissini yansıtabilir.',
    ],
    reflectionQuestions: [
      'Rüyadaki su sakin miydi yoksa hareketli mi?',
      'Bu görüntüyü düşündüğünde hangi duygu öne çıkıyor?',
    ],
    scientificNote:
      'Su ve deniz imgelerinin evrensel tek bir nörobiyolojik anlamı yoktur; görsel imgeler kişisel anılar ve duygusal tonla birlikte değerlendirilir.',
    ...BASE_SYMBOL_META,
  },
  {
    id: 'sym-yilan',
    slug: 'yilan',
    term: 'Yılan',
    shortSummary: 'Kültürel anlatılarda dönüşüm, dikkat veya tetikte olma hissini çağrıştırabilir.',
    commonThemes: ['Dönüşüm', 'Dikkat', 'Belirsiz tehdit', 'İçsel sezgi'],
    possibleContexts: [
      'Rüyadaki yılan korkutucuysa gündelik yaşamda kaçınılan bir konuya işaret ediyor gibi hissedilebilir.',
      'Sakin bir yılan bazı kültürlerde değişim ve kabuk değiştirme metaforu olarak da okunur.',
    ],
    reflectionQuestions: [
      'Rüyada yılandan uzaklaşmaya mı çalıştın, yoksa onu sakince mi izledin?',
      'Yakın zamanda dikkatini çeken veya seni huzursuz eden bir durum var mı?',
    ],
    scientificNote:
      'Kültürel ve evrimsel çağrışımlar nedeniyle tehlike duygusu uyandıran imgeler rüyalarda daha canlı hatırlanabilir; tek bir kesin yorum bulunmaz.',
    ...BASE_SYMBOL_META,
  },
  {
    id: 'sym-ucmak',
    slug: 'ucmak',
    term: 'Uçmak',
    shortSummary: 'Özgürlük, hafifleme ve yeni bir bakış açısı arayışıyla sıkça ilişkilendirilir.',
    commonThemes: ['Özgürlük', 'Kontrol', 'Hafifleme', 'Uzaklaşma'],
    possibleContexts: [
      'Rahatça süzülmek özgüven veya ferahlama hissini çağrıştırabilir.',
      'Yükselmekte zorlanmak ise engellenmişlik ya da yorgunluk duygusuyla bağlantılı hissedilebilir.',
    ],
    reflectionQuestions: [
      'Uçarken kendini özgür mü yoksa tedirgin mi hissettin?',
      'Şu sıralar hangi yüklerden hafiflemek istiyorsun?',
    ],
    scientificNote:
      'Uçma hissi, REM uykusundaki kas gevşemesi ve denge algısındaki değişimlerle birlikte öznel olarak deneyimlenebilir.',
    ...BASE_SYMBOL_META,
  },
  {
    id: 'sym-dusmek',
    slug: 'dusmek',
    term: 'Düşmek',
    shortSummary: 'Kontrol kaybı, belirsizlik veya uykuya dalış anındaki fiziksel sıçramalarla eşleşebilir.',
    commonThemes: ['Kontrol kaybı', 'Belirsizlik', 'Ani uyanma', 'Destek arayışı'],
    possibleContexts: [
      'Stresli ya da kararsız dönemlerde boşluğa düşme teması daha sık hatırlanabilir.',
      'Uykuya geçişteki istemsiz kas sıçramaları (hipnik sıçrama) da düşme hissini tetikleyebilir.',
    ],
    reflectionQuestions: [
      'Düşme hissi uykuya dalarken mi yoksa uzun bir rüyanın ortasında mı oldu?',
      'Yaşamında zeminini kaygan hissettiğin bir alan var mı?',
    ],
    scientificNote:
      'Uykuya geçiş evrelerinde (N1) yaşanan kas seğirmeleri beyin tarafından düşme benzeri bir his olarak algılanabilir; bu tamamen yaygındır.',
    ...BASE_SYMBOL_META,
  },
  {
    id: 'sym-kovalanmak',
    slug: 'kovalanmak',
    term: 'Kovalanmak',
    shortSummary: 'Kaçınma, baskı altında hissetme veya yüzleşmekten çekinilen durumları çağrıştırabilir.',
    commonThemes: ['Kaçınma', 'Baskı', 'Kaygı', 'Harekete geçme'],
    possibleContexts: [
      'Bir şeyden kaçarken ağırlaşmak veya koşamamak yoğun stres dönemlerinde sık görülen rüya temalarındandır.',
      'Kovalayan figürün belirsiz olması çoğu zaman somut bir kişiden çok genel bir kaygı hissini yansıtabilir.',
    ],
    reflectionQuestions: [
      'Rüyada seni kovalayan şey somut muydu yoksa belirsiz miydi?',
      'Son zamanlarda ertelediğin veya yüzleşmekten kaçındığın bir konu var mı?',
    ],
    scientificNote:
      'REM uykusunda tehdit algısıyla ilişkili beyin devrelerinin aktif olması kovalanma benzeri canlı senaryoları tetikleyebilir.',
    ...BASE_SYMBOL_META,
  },
  {
    id: 'sym-dis-dokulmesi',
    slug: 'dis-dokulmesi',
    term: 'Diş Dökülmesi',
    shortSummary: 'Öz imaj, değişim kaygısı veya kırılganlık hisleriyle sıkça ilişkilendirilen yaygın tema.',
    commonThemes: ['Kırılganlık', 'Öz imaj', 'Değişim', 'İletişim'],
    possibleContexts: [
      'Kültürel anlatılarda dış görünüş, yaş alma veya kontrol edilemeyen değişim kaygısıyla anılır.',
      'Bazı kişilerde uyku sırasında diş sıkma (bruksizm) gibi fiziksel hisler de bu imgeye eşlik edebilir.',
    ],
    reflectionQuestions: [
      'Rüyada dişlerinin dökülmesi sende utanç mı, korku mu yoksa rahatlama mı yarattı?',
      'Kendini ifade etmekte veya kontrolü korumakta zorlandığın bir durum var mı?',
    ],
    scientificNote:
      'Diş dökülmesi rüyasının kesin bir psikolojik anlamı kanıtlanmamıştır; gündelik kaygıların yanında ağız/çene kaynaklı fiziksel uyarılarla da çakışabilir.',
    ...BASE_SYMBOL_META,
  },
  {
    id: 'sym-olum',
    slug: 'olum',
    term: 'Ölüm',
    shortSummary: 'Çoğu sembolik okumada gerçek bir kayıptan çok bir dönemin kapanışı ve yeni başlangıç olarak yorumlanır.',
    commonThemes: ['Bitiş', 'Yenilenme', 'Ayrılık kaygısı', 'Geçiş'],
    possibleContexts: [
      'Bir alışkanlığın, ilişkinin veya yaşam evresinin sona ermesi gibi dönüşüm temalarıyla ilişkilendirilir.',
      'Yakın zamanda yaşanan gerçek bir kayıp veya hastalık kaygısı da bu temayı rüyaya taşıyabilir.',
    ],
    reflectionQuestions: [
      'Rüyanın tonu korkutucu muydu yoksa kabullenici miydi?',
      'Hayatında kapanmakta olan veya değişen bir sayfa var mı?',
    ],
    scientificNote:
      'Ölüm temalı rüyalar kehanet değildir; korku, yas veya büyük değişimlere eşlik eden duyguların rüya belleğinde işlenmesinin bir yansıması olabilir.',
    ...BASE_SYMBOL_META,
  },
  {
    id: 'sym-bebek',
    slug: 'bebek',
    term: 'Bebek',
    shortSummary: 'Yeni başlangıçlar, sorumluluk, şefkat ve özen gösterme ihtiyacını çağrıştırabilir.',
    commonThemes: ['Yeni başlangıç', 'Sorumluluk', 'Şefkat', 'Savunmasızlık'],
    possibleContexts: [
      'Yeni bir proje, alışkanlık veya yaşam hedefi geliştirme süreciyle bağdaştırılabilir.',
      'Rüyada bebeği kaybetmek veya koruyamamak, sorumluluk altında bunalma hissini yansıtabilir.',
    ],
    reflectionQuestions: [
      'Rüyadaki bebekle ilişkin nasıldı — koruyucu mu, şaşkın mı, huzurlu mu?',
      'Yaşamında özenle büyütmek istediğin yeni bir fikir veya dönem var mı?',
    ],
    scientificNote:
      'Bebek imgeleri günlük yaşam beklentileri, aile gündemi ve empati duygularının anı ağlarıyla birleşmesinden doğabilir.',
    ...BASE_SYMBOL_META,
  },
  {
    id: 'sym-ev',
    slug: 'ev',
    term: 'Ev',
    shortSummary: 'Güvenlik duygusu, aidiyet ve kişinin kendi iç dünyasıyla sıkça özdeşleştirilir.',
    commonThemes: ['Güvenlik', 'Aidiyet', 'İç dünya', 'Anılar'],
    possibleContexts: [
      'Eski veya çocukluk evi geçmiş anıları ve alışılmış güven hissini çağrıştırabilir.',
      'Bilinmeyen odalar keşfetmek, henüz tanınmayan yönlere veya yeni ihtimallere duyulan merakı simgeleyebilir.',
    ],
    reflectionQuestions: [
      'Ev tanıdık mıydı yoksa daha önce hiç görmediğin odaları mı vardı?',
      'Kendini güvende ve evinde hissettiren unsurlar neler?',
    ],
    scientificNote:
      'Tanıdık mekânlar uzun süreli belleğin en güçlü referansları arasında yer alır; bu nedenle rüyaların sahne tasarımında sıkça kullanılır.',
    ...BASE_SYMBOL_META,
  },
  {
    id: 'sym-kapi',
    slug: 'kapi',
    term: 'Kapı',
    shortSummary: 'Eşik, fırsat, sınır koyma veya karar aşamalarıyla ilişkilendirilen sembol.',
    commonThemes: ['Yeni fırsat', 'Sınırlar', 'Karar', 'Gizem'],
    possibleContexts: [
      'Açık bir kapı yeni olasılıklara açıklık, kilitli bir kapı ise engel veya sınır hissini çağrıştırabilir.',
      'Kapının ardını görememek belirsizliğe karşı merak ya da çekince duygusunu yansıtabilir.',
    ],
    reflectionQuestions: [
      'Kapı açık mıydı, kilitli miydi yoksa sen mi açmaya çalıştın?',
      'Şu an eşiğinde durduğun bir karar var mı?',
    ],
    scientificNote:
      'Kapılar ve eşikler anlatısal rüyalarda bir sahneden diğerine geçişi sağlayan yaygın görsel bağlantılar olarak ortaya çıkar.',
    ...BASE_SYMBOL_META,
  },
  {
    id: 'sym-orman',
    slug: 'orman',
    term: 'Orman',
    shortSummary: 'Doğal keşif, bilinmeyen yollar, yalnız kalma veya dinginlik temaları taşır.',
    commonThemes: ['Keşif', 'Belirsizlik', 'Dinginlik', 'Yol arayışı'],
    possibleContexts: [
      'Aydınlık ve ferah bir orman sakinleşme ve doğayla bağ kurma hissini çağrıştırabilir.',
      'Karanlık veya yolların kaybolduğu orman, yönünü bulmaya çalışırken hissedilen belirsizliği yansıtabilir.',
    ],
    reflectionQuestions: [
      'Ormanda kaybolmuş mu hissettin yoksa merakla keşifte miydin?',
      'Zihnini sadeleştirmek için nasıl bir ortama ihtiyaç duyuyorsun?',
    ],
    scientificNote:
      'Doğa sahneleri rüyalarda duygusal kontrast oluşturmak için (huzur vs. belirsizlik) sıkça görülür; kesin tek bir anlamı yoktur.',
    ...BASE_SYMBOL_META,
  },
  {
    id: 'sym-hayvanlar',
    slug: 'hayvanlar',
    term: 'Hayvanlar',
    shortSummary: 'İçgüdüler, yakınlık, koruyuculuk veya doğallık hisleriyle ilişkilendirilebilir.',
    commonThemes: ['İçgüdü', 'Sadakat', 'Özgürlük', 'Tetikte olma'],
    possibleContexts: [
      'Evcil ve sakin hayvanlar güven ve şefkat çağrışımı yaratabilir.',
      'Yabani veya hızlı hareket eden hayvanlar ise bastırılmış enerji ya da ani tepki duygularını yansıtabilir.',
    ],
    reflectionQuestions: [
      'Rüyadaki hayvanın davranışı nasıldı ve sana ne hissettirdi?',
      'O hayvan senin gözünde en çok hangi özelliği temsil ediyor?',
    ],
    scientificNote:
      'Hayvan sembollerinin anlamı kişiden kişiye ve kültürden kültüre büyük ölçüde değişir; kişisel deneyimlerin etkisi belirleyicidir.',
    ...BASE_SYMBOL_META,
  },
  {
    id: 'sym-ates',
    slug: 'ates',
    term: 'Ateş',
    shortSummary: 'Güçlü enerji, dönüşüm, tutku veya yoğun öfke/kaygı gibi karşıt temaları barındırır.',
    commonThemes: ['Enerji', 'Dönüşüm', 'Öfke veya tutku', 'Sıcaklık'],
    possibleContexts: [
      'Kontrollü bir ateş (ör. kamp ateşi) sıcaklık, odak ve huzur çağrıştırabilir.',
      'Kontrolden çıkan yangın ise bunalmışlık, gerginlik veya ani değişim kaygısına eşlik edebilir.',
    ],
    reflectionQuestions: [
      'Ateş ısıtan sakin bir ışık mıydı yoksa tehdit edici miydi?',
      'Son günlerde seni hem heyecanlandıran hem yoran bir durum var mı?',
    ],
    scientificNote:
      'Parlak ve yüksek kontrastlı imgeler duygusal yoğunluk dönemlerinde görsel bellekte daha güçlü yer edinebilir.',
    ...BASE_SYMBOL_META,
  },
  {
    id: 'sym-araba',
    slug: 'araba',
    term: 'Araba',
    shortSummary: 'Yön belirleme, yaşam temposu ve kontrol duygusuyla sıkça bağdaştırılır.',
    commonThemes: ['Yön', 'Kontrol', 'Hız ve tempo', 'Sorumluluk'],
    possibleContexts: [
      'Direksiyonda olmak karar alma hissini, yolcu koltuğunda olmak ise akışı başkasına bırakma durumunu çağrıştırabilir.',
      'Frenlerin tutmaması veya kontrolün kaybolması gündelik yaşam temposunda aşırı yüklenme hissini yansıtabilir.',
    ],
    reflectionQuestions: [
      'Rüyada aracı sen mi sürüyordun yoksa yolcu muydun?',
      'Günlük hayatının hızı şu an sana uygun geliyor mu?',
    ],
    scientificNote:
      'Araç kullanma gibi sık tekrar edilen gündelik eylemler, motor ve mekansal belleğin etkisiyle rüyalarda kolayca belirir.',
    ...BASE_SYMBOL_META,
  },
  {
    id: 'sym-merdiven',
    slug: 'merdiven',
    term: 'Merdiven',
    shortSummary: 'Aşamalar hâlinde ilerleme, çaba, yükselme veya geri dönüş hissini çağrıştırabilir.',
    commonThemes: ['İlerleme', 'Çaba', 'Geçiş', 'Denge'],
    possibleContexts: [
      'Yukarı çıkmak hedefler ve gelişim isteğiyle, aşağı inmek ise içe dönüş veya geçmişe bakışla ilişkilendirilebilir.',
      'Sonsuz ya da eksik basamaklı merdiven, sonuca ulaşma konusunda sabırsızlık veya belirsizlik hissini yansıtabilir.',
    ],
    reflectionQuestions: [
      'Merdivenlerden yukarı mı çıkıyordun, aşağı mı iniyordun?',
      'Şu an hangi konuda adım adım ilerlemeye çalışıyorsun?',
    ],
    scientificNote:
      'Yükselme ve inme imgeleri denge ve hareket algısının rüya içindeki soyut bir yansıması olabilir; kesin teşhis anlamı taşımaz.',
    ...BASE_SYMBOL_META,
  },
];
