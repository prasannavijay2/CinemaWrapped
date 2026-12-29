import type { Movie } from '../types/movie.js';

interface FixtureLangSpec {
  code: string;
  count: number;
  titles: string[];
  nativeSamples?: string[];
  directors: string[];
  castPool: string[];
}

const LANGUAGE_SPECS: FixtureLangSpec[] = [
  {
    code: 'ta',
    count: 160,
    titles: [
      'Kaveri Express', 'Vetri Maaran Chronicles', 'Madras Midnight', 'Thalapathy 26',
      'Nilgiri Mist', 'Aruvi Reborn', 'Chennai Central 99', 'Koodal Nagar Nights',
      'Soorarai Vaazhthu', 'Vannam Konda', 'Oru Kadhal Kavidhai', 'Marudham Storm',
      'Meenambakkam', 'Poompuhar Tide', 'Chola Horizon', 'Vaigai Drift',
      'Kurinji Bloom', 'Thanjavur Gold', 'Puducherry Blue', 'Kanyakumari Dawn',
      'Nagercoil Noon', 'Rameswaram Bridge', 'Velachery Beat', 'Teynampet Noir',
      'Kottayam Junction', 'Ennore Harbour', 'Tirunelveli Halwa', 'Coimbatore Shift',
      'Salem Steel', 'Erode Monsoon', 'Vellore Shadows', 'Kanchipuram Silk',
      'Pollachi Green', 'Yercaud Echoes', 'Dhanushkodi Wind', 'Chepauk Roar',
      'Marina Dusk', 'Mylapore Melody', 'Royapuram Ghost', 'Adyar Riverfront',
    ],
    nativeSamples: [
      'காவேரி எக்ஸ்பிரஸ்', 'மதராஸ் நள்ளிரவு', 'நீலகிரி பனி', 'மருதம் புயல்',
      'சோழன் எல்லை', 'வைகை அலை', 'குறிஞ்சி மலர்', 'தஞ்சாவூர் தங்கம்',
    ],
    directors: ['Karthik Subbaraj', 'Lokesh Kanagaraj', 'Mari Selvaraj', 'Pa. Ranjith', 'Sudha Kongara', 'Vetrimaaran', 'H. Vinoth', 'Nelson Dilipkumar'],
    castPool: ['Suriya', 'Vijay Sethupathi', 'Dhanush', 'Vikram', 'Sai Pallavi', 'Trisha', 'Karthi', 'Sivakarthikeyan', 'Nayanthara', 'Keerthy Suresh'],
  },
  {
    code: 'en',
    count: 80,
    titles: [
      'Meridian Protocol', 'Glass Horizon', 'The Last Projectionist', 'Solaris Nine',
      'Paper Astronaut', 'Velvet Static', 'Northern Lights Over Oslo', 'Neon Requiem',
      'Clockwork Harbor', 'Silverline Odyssey', 'Echoes of Arcadia', 'Desert Frequency',
      'After the Curtain', 'Parallel Lives', 'Blue Hour Sonata', 'Iron Canopy',
      'Starlight Motel', 'The Quiet Signal', 'Crimson Almanac', 'Atlantic Crossing',
    ],
    directors: ['Christopher Nolan', 'Denis Villeneuve', 'Greta Gerwig', 'Ryan Coogler', 'Celine Song', 'Alex Garland', 'Chloe Zhao', 'Jordan Peele'],
    castPool: ['Zendaya', 'Timothee Chalamet', 'Florence Pugh', 'Dev Patel', 'Oscar Isaac', 'Saoirse Ronan', 'Michael B. Jordan', 'Anya Taylor-Joy'],
  },
  {
    code: 'ml',
    count: 50,
    titles: [
      'Kochi Monsoon', 'Alappuzha Boatyard', 'Wayanad Trail', 'Munnar Mist',
      'Fort Kochi Blues', 'Thrissur Pooram Beat', 'Varkala Cliff', 'Idukki Gold Dust',
      'Palakkad Gap', 'Calicut Spice', 'Kottayam Rain', 'Backwater Symphony',
      'Periyar Drift', 'Nilambur Teak', 'Bekal Breeze',
    ],
    nativeSamples: ['കൊച്ചി മൺസൂൺ', 'വയനാട് പാത', 'കോട്ടയം മഴ', 'ആലപ്പുഴ കായൽ'],
    directors: ['Lijo Jose Pellissery', 'Chidambaram', 'Jeethu Joseph', 'Anjali Menon', 'Mahesh Narayanan', 'Basil Joseph'],
    castPool: ['Fahadh Faasil', 'Mammootty', 'Mohanlal', 'Prithviraj Sukumaran', 'Parvathy Thiruvothu', 'Tovino Thomas', 'Naslen', 'Kalyani Priyadarshan'],
  },
  {
    code: 'te',
    count: 50,
    titles: [
      'Godavari Roar', 'Deccan Storm', 'Vijayawada Express', 'Araku Valley',
      'Rayalaseema Crown', 'Charminar Nights', 'Krishna Tide', 'Konaseema Dawn',
      'Hussain Sagar Lights', 'Amaravati Pulse', 'Tirupati Trail', 'Nellore Gold',
      'Vizag Harbour', 'Warangal Fort', 'Nizamabad Echo',
    ],
    nativeSamples: ['గోదావరి గర్జన', 'దక్కన్ తుఫాన్', 'చార్మినార్ రాత్రులు', 'విశాఖ తీరం'],
    directors: ['SS Rajamouli', 'Sukumar', 'Sandeep Reddy Vanga', 'Nag Ashwin', 'Tharun Bhascker', 'Vivek Athreya'],
    castPool: ['Prabhas', 'Allu Arjun', 'NTR Jr', 'Ram Charan', 'Nani', 'Rashmika Mandanna', 'Mrunal Thakur', 'Vijay Deverakonda'],
  },
  {
    code: 'hi',
    count: 50,
    titles: [
      'Bombay Noir', 'Marine Drive 26', 'Jaipur Mirage', 'Ladakh Crossing',
      'Old Delhi Lanes', 'Bandra Sunset', 'Varanasi Ghats', 'Shimla Winter',
      'Kolkata Tramway', 'Goa After Midnight', 'Chandni Chowk Express', 'Udaipur Echo',
      'Darjeeling Tea Leaves', 'Amritsar Dawn', 'Pune Rain',
    ],
    nativeSamples: ['बॉम्बे नॉयर', 'मरीन ड्राइव', 'लद्दाख क्रॉसिंग', 'पुरानी दिल्ली'],
    directors: ['Zoya Akhtar', 'Vikramaditya Motwane', 'Rajkumar Hirani', 'Sriram Raghavan', 'Neeraj Ghaywan', 'Kiran Rao'],
    castPool: ['Ranbir Kapoor', 'Alia Bhatt', 'Vikrant Massey', 'Tabu', 'Rajkummar Rao', 'Deepika Padukone', 'Triptii Dimri', 'Vicky Kaushal'],
  },
  {
    code: 'kn',
    count: 30,
    titles: [
      'Bengaluru 560001', 'Mangaluru Coast', 'Mysuru Palace Rain', 'Coorg Coffee',
      'Hampi Stones', 'Kudremukh Peak', 'Gokarna Tide', 'Shivamogga Mist',
      'Udupi Midnight', 'Nandi Hills Dawn',
    ],
    nativeSamples: ['ಬೆಂಗಳೂರು ೫೬೦೦೦೧', 'ಮಂಗಳೂರು ತೀರ', 'ಹಂಪಿ ಕಲ್ಲುಗಳು'],
    directors: ['Rakshit Shetty', 'Rishab Shetty', 'Hemanth M Rao', 'Pawan Kumar', 'Raj B Shetty'],
    castPool: ['Rishab Shetty', 'Rakshit Shetty', 'Yash', 'Rukmini Vasanth', 'Sapthami Gowda', 'Dhananjaya'],
  },
  {
    code: 'ko',
    count: 20,
    titles: [
      'Seoul Station 4AM', 'Busan Tide', 'Jeju Stone Wind', 'Han River Reflection',
      'Gangnam Static', 'Gyeongju Autumn', 'Incheon Fog', 'Daegu Midnight',
    ],
    nativeSamples: ['서울역 새벽 4시', '부산의 파도', '제주 돌바람'],
    directors: ['Park Chan-wook', 'Bong Joon-ho', 'Na Hong-jin', 'Lee Chang-dong'],
    castPool: ['Song Kang-ho', 'Kim Tae-ri', 'Lee Byung-hun', 'Park Hae-il', 'Jeon Do-yeon'],
  },
  {
    code: 'ja',
    count: 15,
    titles: [
      'Kyoto Paper Lantern', 'Shinjuku Rain', 'Hokkaido Snow Line', 'Kamakura Wave',
      'Osaka Neon', 'Nagasaki Harbor', 'Sapporo Clock',
    ],
    nativeSamples: ['京都の紙提灯', '新宿の雨', '北海道雪線'],
    directors: ['Hirokazu Kore-eda', 'Ryusuke Hamaguchi', 'Makoto Shinkai', 'Hayao Miyazaki'],
    castPool: ['Sakura Ando', 'Hidetoshi Nishijima', 'Ken Watanabe', 'Suzu Hirose'],
  },
  {
    code: 'fr',
    count: 10,
    titles: [
      'Les Ombres de Lyon', 'Café Belleville', 'Soleil sur Marseille', 'Le Dernier Train',
      'Nuit Blanche à Paris',
    ],
    directors: ['Justine Triet', 'Celine Sciamma', 'Jacques Audiard'],
    castPool: ['Lea Seydoux', 'Adele Exarchopoulos', 'Vincent Cassel', 'Taher Rahim'],
  },
  {
    code: 'es',
    count: 10,
    titles: [
      'Madrid Bajo Cero', 'El Silencio de Sevilla', 'Cartagena Azul', 'Tren del Sur',
      'Noche en Buenos Aires',
    ],
    directors: ['Pedro Almodovar', 'J.A. Bayona', 'Rodrigo Sorogoyen'],
    castPool: ['Penelope Cruz', 'Javier Bardem', 'Ricardo Darin', 'Ana de Armas'],
  },
  { code: 'de', count: 10, titles: ['Berlin U-Bahn 8', 'Alpen Echo', 'Hamburg Nebel'], directors: ['Wim Wenders', 'Christian Petzold'], castPool: ['Sandra Huller', 'Franz Rogowski'] },
  { code: 'it', count: 10, titles: ['Roma Notturna', 'Napoli Veloce', 'Venezia Riflesso'], directors: ['Luca Guadagnino', 'Paolo Sorrentino'], castPool: ['Toni Servillo', 'Alba Rohrwacher'] },
  { code: 'th', count: 10, titles: ['Bangkok Rain Market', 'Chiang Mai Dawn'], directors: ['Nattawut Poonpiriya', 'Pat Boonnitipat'], castPool: ['Putthipong Assaratanakul'] },
  { code: 'id', count: 10, titles: ['Jakarta Dusk', 'Bali Volcano Sky'], directors: ['Joko Anwar', 'Timo Tjahjanto'], castPool: ['Iko Uwais', 'Joe Taslim'] },
  { code: 'tr', count: 10, titles: ['Bosphorus Crossing', 'Anatolia Winter'], directors: ['Nuri Bilge Ceylan'], castPool: ['Merve Dizdar'] },
];

const GENRE_CLUSTERS: number[][] = [
  [53, 80, 9648],     // Thriller, Crime, Mystery
  [28, 12, 53],       // Action, Adventure, Thriller
  [18, 10749],        // Drama, Romance
  [35, 18],           // Comedy, Drama
  [878, 28, 12],      // Sci-Fi, Action, Adventure
  [27, 53, 9648],     // Horror, Thriller, Mystery
  [18, 36],           // Drama, History
  [16, 12, 10751],    // Animation, Adventure, Family
  [18, 10402],        // Drama, Music
];

const SUBTITLES = [
  '', '', '', ': Part I', ': The Reckoning', ': Chapter Two', ' Returns', ' — Uncut', ' Zero', ' Rising',
];

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function generateFixtureCatalogue(targetYear = 2026, maxDate = '2026-12-07'): Movie[] {
  const movies: Movie[] = [];
  let nextId = 900001;
  const nowIso = new Date().toISOString();

  // Compute eligible max month/day within targetYear
  const maxParts = maxDate.split('-').map(Number);
  const maxMonth = maxParts[0] === targetYear ? maxParts[1] : 12;
  const maxDay = maxParts[0] === targetYear ? maxParts[2] : 28;

  for (const spec of LANGUAGE_SPECS) {
    for (let i = 0; i < spec.count; i++) {
      const id = nextId++;
      const baseTitle = spec.titles[i % spec.titles.length];
      const suffix = i >= spec.titles.length
        ? `${SUBTITLES[(i + spec.code.charCodeAt(0)) % SUBTITLES.length]} ${Math.floor(i / spec.titles.length) + 1}`.trim()
        : '';
      const title = suffix ? `${baseTitle}${suffix.startsWith(':') ? suffix : ' ' + suffix}` : baseTitle;
      const nativeSample = spec.nativeSamples && i < spec.nativeSamples.length
        ? spec.nativeSamples[i]
        : title;

      // Distribute release dates across eligible months up to maxDate
      const month = ((i * 7 + id) % maxMonth) + 1;
      const dayCap = month === maxMonth ? Math.max(1, maxDay) : 28;
      const day = ((i * 11 + id) % dayCap) + 1;
      const releaseDate = `${targetYear}-${pad2(month)}-${pad2(day)}`;

      const cluster = GENRE_CLUSTERS[(i + id) % GENRE_CLUSTERS.length];
      const director = spec.directors[(i + id) % spec.directors.length];
      const cast1 = spec.castPool[(i * 2) % spec.castPool.length];
      const cast2 = spec.castPool[(i * 2 + 1) % spec.castPool.length];
      const cast3 = spec.castPool[(i * 2 + 2) % spec.castPool.length];

      // Popularity peaks for earlier items, with Tamil & English getting higher top popularity
      const langBoost = spec.code === 'ta' ? 140 : spec.code === 'en' ? 135 : 100;
      const popularity = Number((langBoost / (1 + i * 0.14) + ((id % 17) * 0.4)).toFixed(2));
      const voteAverage = Number((5.8 + ((id * 13) % 32) / 10).toFixed(1));
      const voteCount = Math.max(18, Math.round(popularity * 14 + (id % 90)));

      // Intentionally keep ~12% runtime as null to preserve honest "known/estimated watch time" handling
      const hasKnownRuntime = (i + id) % 8 !== 0;
      const runtime = hasKnownRuntime ? 105 + ((i * 19 + id) % 68) : null;

      movies.push({
        id,
        title,
        originalTitle: nativeSample,
        originalLanguage: spec.code,
        releaseDate,
        posterPath: null,
        backdropPath: null,
        overview: `Development fixture entry for ${title} (${targetYear}), a ${spec.code.toUpperCase()} cinema release directed by ${director}. Configure TMDB_API_KEY and run sync:movies to load live TMDB 2026 releases.`,
        popularity,
        voteAverage,
        voteCount,
        genreIds: cluster,
        runtime,
        director,
        mainCast: Array.from(new Set([cast1, cast2, cast3])),
        isFixture: true,
        needsReview: false,
        updatedAt: nowIso,
      });
    }
  }

  return movies.sort((a, b) => b.popularity - a.popularity || a.id - b.id);
}
