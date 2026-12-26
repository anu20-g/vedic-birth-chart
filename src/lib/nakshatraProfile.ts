import { ChartData, PlanetPosition, SIGNS } from './astro';

export interface NakshatraProfile {
  name: string;
  symbol: string;
  deity: string;
  yoniAnimal: string;
  yoniPair: string;
  sacredTree: string;
  botanicalNote: string;
  gana: 'Deva' | 'Manushya' | 'Rakshasa';
  pros: string[];
  cons: string[];
  interests: string[];
  avoidSubstances: string[];
  birthDosh: {
    name: string;
    severity: 'none' | 'mild' | 'significant';
    note: string;
  };
  baseDaan: string;
}

export const NAKSHATRA_PROFILES: Record<string, NakshatraProfile> = {
  Ashwini: {
    name: 'Ashwini', symbol: 'Horse Head', deity: 'Ashwini Kumaras',
    yoniAnimal: 'Horse (Ashwa)', yoniPair: 'Male Horse', sacredTree: 'Poison Nut (Kuchla / Strychnos nux-vomica)',
    botanicalNote: 'Traditional medicinal tree (handled only in purified classical form)', gana: 'Deva',
    pros: ['Swift initiative and healing instinct', 'Independent, pioneering courage', 'Directness and youthful energy'],
    cons: ['Impatience with slow processes', 'Impulsive starts without long-term pacing', 'Restlessness'],
    interests: ['Medicine & emergency care', 'Sports, speed & vehicles', 'Entrepreneurship & early-stage work'],
    avoidSubstances: ['Excess stimulants (caffeine/energy drinks)', 'Raw/unrefined toxins', 'High-heat spicy foods during agitation'],
    birthDosh: { name: 'Gandmool Dosh (Ketu)', severity: 'significant', note: 'Water-Fire junction (Pisces–Aries). Traditional Shanti puja recommended on the 27th day after birth when Moon returns to Ashwini.' },
    baseDaan: 'Multi-colored blanket, sesame seeds, or horse/animal fodder on Tuesday or Ketu hora.',
  },
  Bharani: {
    name: 'Bharani', symbol: 'Yoni (Vessel)', deity: 'Yama',
    yoniAnimal: 'Elephant (Gaja)', yoniPair: 'Male Elephant', sacredTree: 'Indian Gooseberry (Amla / Phyllanthus emblica)',
    botanicalNote: 'Nourishing Rasayana tree symbolizing endurance and renewal', gana: 'Manushya',
    pros: ['Deep stamina and ability to carry heavy responsibility', 'Creative intensity and honesty', 'Strong protective loyalty'],
    cons: ['Tendency toward extremes or jealousy', 'Over-control under stress', 'Burdened by others’ crises'],
    interests: ['Design, arts & transformation work', 'Finance, law & justice', 'Healing, midwifery & psychology'],
    avoidSubstances: ['Intoxicants & alcohol', 'Overly heavy, stale or tamasic foods', 'Excess iron/heat-inducing supplements'],
    birthDosh: { name: 'Yama-Adhipati Sensitivity', severity: 'mild', note: 'Ruled by Yama; not a Gandmool dosh, but classical texts advise disciplined conduct and honoring elders.' },
    baseDaan: 'White rice, curd, white cloth, or silver-toned utility item on Friday.',
  },
  Krittika: {
    name: 'Krittika', symbol: 'Flame / Razor', deity: 'Agni',
    yoniAnimal: 'Sheep / Goat (Mesha)', yoniPair: 'Female Goat', sacredTree: 'Cluster Fig (Gular / Ficus racemosa)',
    botanicalNote: 'Cooling fig tree balancing Krittika’s fiery solar sharpness', gana: 'Rakshasa',
    pros: ['Sharp discernment and ability to cut through falsehood', 'Digestive/transformative willpower', 'Dignified leadership'],
    cons: ['Blunt or cutting speech', 'Stubborn anger when challenged', 'Over-criticism of self and others'],
    interests: ['Culinary arts & metallurgy', 'Defense, engineering & research', 'Purification, teaching & philosophy'],
    avoidSubstances: ['Excess alcohol & tobacco', 'Over-acidic or burnt/deep-fried foods', 'Harsh chemical irritants'],
    birthDosh: { name: 'Agni-Teja Consideration', severity: 'mild', note: 'High solar-fire temperament; especially sensitive in Aries 1st pada. Avoid anger-driven decisions.' },
    baseDaan: 'Wheat, jaggery, copper vessel, or red lentils on Sunday.',
  },
  Rohini: {
    name: 'Rohini', symbol: 'Ox Cart / Chariot', deity: 'Brahma (Prajapati)',
    yoniAnimal: 'Serpent (Sarpa)', yoniPair: 'Male Serpent', sacredTree: 'Java Plum (Jamun / Syzygium cumini)',
    botanicalNote: 'Fertile, cooling fruit tree linked to growth and abundance', gana: 'Manushya',
    pros: ['Magnetic aesthetic sense and creativity', 'Steady capacity to build wealth and beauty', 'Nurturing warmth'],
    cons: ['Possessiveness and attachment', 'Stubborn resistance to change', 'Material over-indulgence'],
    interests: ['Agriculture, hospitality & real estate', 'Music, fashion, cinema & craft', 'Nutrition & luxury curation'],
    avoidSubstances: ['Excess refined sugar & dairy bloat', 'Narcotics or sedating intoxicants', 'Over-consumption of rich sweets'],
    birthDosh: { name: 'No Major Birth Dosh', severity: 'none', note: 'Generally considered one of the most auspicious Janma Nakshatras for growth and nourishment.' },
    baseDaan: 'White sweets, milk, rice, or clean water donation on Monday.',
  },
  Mrigashira: {
    name: 'Mrigashira', symbol: 'Deer Head', deity: 'Soma',
    yoniAnimal: 'Serpent (Sarpa)', yoniPair: 'Female Serpent', sacredTree: 'Cutch Tree (Khair / Senegalia catechu)',
    botanicalNote: 'Astringent forest tree associated with clarity and speech', gana: 'Deva',
    pros: ['Inquisitive, observant mind', 'Gentle communication and artistic grace', 'Skillful researcher and seeker'],
    cons: ['Chronic restlessness or second-guessing', 'Indecisiveness in commitments', 'Over-sensitivity to friction'],
    interests: ['Travel, journalism & writing', 'Textiles, perfumery & botany', 'Analytics, software & exploration'],
    avoidSubstances: ['Excess cold/damp raw foods', 'Heavy sedatives', 'Stimulants that trigger nervous exhaustion'],
    birthDosh: { name: 'No Major Birth Dosh', severity: 'none', note: 'Generally balanced; restlessness is managed through consistent routine and breathwork.' },
    baseDaan: 'Red lentils (masoor dal), red cloth, or jaggery on Tuesday.',
  },
  Ardra: {
    name: 'Ardra', symbol: 'Teardrop / Diamond', deity: 'Rudra',
    yoniAnimal: 'Dog (Shwan)', yoniPair: 'Female Dog', sacredTree: 'Krishna Agar / Indian Long Pepper (Agaru)',
    botanicalNote: 'Aromatic resinous wood symbolizing clarity after storm', gana: 'Manushya',
    pros: ['Fierce analytical breakthroughs after upheaval', 'Resilience through emotional storms', 'Technical brilliance'],
    cons: ['Sudden outbursts or sharp sarcasm', 'Overthinking past losses', 'Tendency toward skepticism'],
    interests: ['Computing, AI, electronics & meteorology', 'Crisis medicine & investigation', 'Depth psychology & philosophy'],
    avoidSubstances: ['Alcohol, smoking & recreational drugs', 'Over-processed fast food', 'Artificial stimulants'],
    birthDosh: { name: 'Rudra-Intensity Consideration', severity: 'mild', note: 'Emotional turbulence is inherent to Ardra; cultivating steadiness softens sudden disruptions.' },
    baseDaan: 'Black urad dal, mustard oil, or food for stray dogs / shelters on Saturday or Wednesday.',
  },
  Punarvasu: {
    name: 'Punarvasu', symbol: 'Bow & Quiver', deity: 'Aditi',
    yoniAnimal: 'Cat (Marjara)', yoniPair: 'Female Cat', sacredTree: 'Bamboo (Bans / Bambusa vulgaris)',
    botanicalNote: 'Hollow, resilient grass symbolizing renewal and flexibility', gana: 'Deva',
    pros: ['Remarkable ability to rebound from setbacks', 'Ethical generosity and calm optimism', 'Adaptable intellect'],
    cons: ['Over-simplifying complex dangers', 'Repeating comfortable patterns', 'Occasional indecisiveness'],
    interests: ['Teaching, publishing & counseling', 'Architecture, ecology & travel', 'Spiritual study & community building'],
    avoidSubstances: ['Excess sweets or damp heavy meals', 'Stale leftovers', 'Over-reliance on escapist media'],
    birthDosh: { name: 'No Major Birth Dosh', severity: 'none', note: 'Highly protective birth star associated with recovery and safe return.' },
    baseDaan: 'Yellow lentils (chana dal), turmeric, books, or bananas on Thursday.',
  },
  Pushya: {
    name: 'Pushya', symbol: 'Cow Udder / Lotus', deity: 'Brihaspati',
    yoniAnimal: 'Sheep / Goat (Mesha)', yoniPair: 'Male Goat', sacredTree: 'Sacred Fig (Peepal / Ficus religiosa)',
    botanicalNote: 'Revered oxygen-rich tree symbolizing spiritual nourishment', gana: 'Deva',
    pros: ['Dependable wisdom and selfless care', 'Disciplined long-term perseverance', 'Natural respect from peers'],
    cons: ['Emotional guardedness or self-sacrifice to exhaustion', 'Rigid adherence to duty', 'Slow to forgive betrayal'],
    interests: ['Governance, law & public service', 'Education, mentorship & dairy/nutrition', 'Charitable institutions'],
    avoidSubstances: ['Heavy grease & overly salty foods', 'Cold damp drinks at night', 'Narcotics'],
    birthDosh: { name: 'No Major Birth Dosh', severity: 'none', note: 'Classically called the most nourishing Nakshatra; caution applies traditionally in marriage timing muhurta only.' },
    baseDaan: 'Black sesame, mustard oil, iron utensil, or warm meals for elders on Saturday.',
  },
  Ashlesha: {
    name: 'Ashlesha', symbol: 'Coiled Serpent', deity: 'Nagas',
    yoniAnimal: 'Cat (Marjara)', yoniPair: 'Male Cat', sacredTree: 'Ironwood (Nagkesar / Mesua ferrea)',
    botanicalNote: 'Fragrant medicinal tree linked to serpent lore and vitality', gana: 'Rakshasa',
    pros: ['Hypnotic perception and strategic foresight', 'Deep occult/psychological intelligence', 'Resourceful endurance'],
    cons: ['Suspicion, secretiveness or holding grudges', 'Manipulative defense when cornered', 'Mood swings'],
    interests: ['Pharmacology, toxicology & surgery', 'Strategy, espionage, finance & law', 'Yoga, Kundalini & psychology'],
    avoidSubstances: ['Toxins, alcohol & unverified drugs', 'Extremely spicy/fermented foods', 'Venomous/pungent chemical exposure'],
    birthDosh: { name: 'Gandmool Dosh (Mercury)', severity: 'significant', note: 'Cancer–Leo water-fire junction. Classical Gandmool Shanti puja is traditionally recommended; strong sensitivity around maternal elders.' },
    baseDaan: 'Green moong dal, camphor, books for students, or snake/biodiversity charity on Wednesday.',
  },
  Magha: {
    name: 'Magha', symbol: 'Royal Throne', deity: 'Pitris (Ancestors)',
    yoniAnimal: 'Rat (Mushaka)', yoniPair: 'Male Rat', sacredTree: 'Banyan (Bargad / Ficus benghalensis)',
    botanicalNote: 'Immense aerial-rooted tree representing lineage and authority', gana: 'Rakshasa',
    pros: ['Innate dignity, command & respect for tradition', 'Generous patron spirit', 'Clear sense of heritage'],
    cons: ['Pride, entitlement or arrogance', 'Over-sensitivity to status loss', 'Rigidity toward newer ideas'],
    interests: ['Executive leadership, history & genealogy', 'Heritage preservation, law & politics', 'Ceremonial arts & architecture'],
    avoidSubstances: ['Excess alcohol & heavy red meats', 'Over-salted royal/rich banquets', 'Pride-driven stimulants'],
    birthDosh: { name: 'Gandmool Dosh (Ketu)', severity: 'significant', note: 'Marks the start of Leo (fire) after Cancer (water). Traditional Gandmool Shanti and Pitru tarpana (honoring ancestors) are advised.' },
    baseDaan: 'Sesame seeds, cooked food in the name of ancestors, or warm blankets on Saturday/Tuesday.',
  },
  'Purva Phalguni': {
    name: 'Purva Phalguni', symbol: 'Front Legs of Bed', deity: 'Bhaga',
    yoniAnimal: 'Rat (Mushaka)', yoniPair: 'Female Rat', sacredTree: 'Flame of the Forest (Palash / Butea monosperma)',
    botanicalNote: 'Bright orange-blossomed tree celebrating vitality and union', gana: 'Manushya',
    pros: ['Charm, warmth & effortless creative expression', 'Talent for joy, celebration & partnership', 'Generous heart'],
    cons: ['Indulgence, procrastination or vanity', 'Seeking constant applause', 'Overspending on comforts'],
    interests: ['Performing arts, music & film', 'Event curation, hospitality & luxury', 'Relationships & wellness'],
    avoidSubstances: ['Alcohol, excessive sugar & late-night bingeing', 'Rich fried snacks', 'Tobacco'],
    birthDosh: { name: 'No Major Birth Dosh', severity: 'none', note: 'Generally auspicious; balance comfort with disciplined creative output.' },
    baseDaan: 'White rice, curd, perfume/sandalwood, or clothing to women on Friday.',
  },
  'Uttara Phalguni': {
    name: 'Uttara Phalguni', symbol: 'Back Legs of Bed', deity: 'Aryaman',
    yoniAnimal: 'Cow (Go)', yoniPair: 'Male Cow (Bull)', sacredTree: 'White Fig (Pakad / Ficus virens)',
    botanicalNote: 'Shade-giving tree symbolizing fairness, contracts and shelter', gana: 'Manushya',
    pros: ['Reliable ethics and honoring agreements', 'Balanced leadership and friendship', 'Practical generosity'],
    cons: ['Taking on too many obligations', 'Subtle stubbornness about rules', 'Over-worrying about public image'],
    interests: ['Law, contracts, mediation & HR', 'Education, administration & philanthropy', 'Medicine & sustainable business'],
    avoidSubstances: ['Excess stimulants & acidic drinks', 'Ultra-processed packaged foods', 'Smoking'],
    birthDosh: { name: 'No Major Birth Dosh', severity: 'none', note: 'Auspicious for partnership, stability, and long-term commitments.' },
    baseDaan: 'Wheat, jaggery, copper, or charitable support for education on Sunday.',
  },
  Hasta: {
    name: 'Hasta', symbol: 'Open Hand', deity: 'Savitar',
    yoniAnimal: 'Buffalo (Mahisha)', yoniPair: 'Female Buffalo', sacredTree: 'Indian Soapberry / Jasmine (Reetha / Juhi)',
    botanicalNote: 'Cleansing plant symbolizing precision and skilled craft', gana: 'Deva',
    pros: ['Exceptional dexterity, wit & practical craft', 'Quick problem-solving and humor', 'Clean execution'],
    cons: ['Over-anxiety and nervous fiddling', 'Cunning shortcuts when stressed', 'Hyper-critical eye'],
    interests: ['Craftsmanship, surgery & dentistry', 'Software engineering, design & finance', 'Astrology & sleight-of-skill'],
    avoidSubstances: ['Excess caffeine & nervous-system stimulants', 'Unregulated pills', 'Cold stale meals'],
    birthDosh: { name: 'No Major Birth Dosh', severity: 'none', note: 'Favorable birth star supporting mastery through hands and intellect.' },
    baseDaan: 'White rice, milk, silver-colored utensil, or green moong on Monday/Wednesday.',
  },
  Chitra: {
    name: 'Chitra', symbol: 'Shining Jewel', deity: 'Vishwakarma',
    yoniAnimal: 'Tiger (Vyaghra)', yoniPair: 'Female Tiger', sacredTree: 'Bael (Bilva / Aegle marmelos)',
    botanicalNote: 'Sacred Shiva tree representing structure, geometry and clarity', gana: 'Rakshasa',
    pros: ['Master architectural & aesthetic vision', 'Charisma and daring originality', 'Strong spatial intelligence'],
    cons: ['Perfectionism that delays completion', 'Image-consciousness', 'Sharp disagreements over taste'],
    interests: ['Architecture, industrial & UI design', 'Jewelry, photography & filmmaking', 'Structural engineering'],
    avoidSubstances: ['Intoxicants & alcohol', 'Overly oily/heavy foods causing sluggishness', 'Harsh fragrances/solvents'],
    birthDosh: { name: 'No Major Birth Dosh', severity: 'none', note: 'Powerful creative star; balancing aesthetics with patience unlocks full potential.' },
    baseDaan: 'Red lentils, copper, jaggery, or planting/offering Bael leaves on Tuesday.',
  },
  Swati: {
    name: 'Swati', symbol: 'Young Shoot in Wind', deity: 'Vayu',
    yoniAnimal: 'Buffalo (Mahisha)', yoniPair: 'Male Buffalo', sacredTree: 'Arjuna Tree (Terminalia arjuna)',
    botanicalNote: 'Heart-strengthening river tree representing poise and balance', gana: 'Deva',
    pros: ['Independent adaptability and polite diplomacy', 'Commercial intelligence and fairness', 'Resilient flexibility'],
    cons: ['Restless drifting without anchors', 'Avoidance of direct confrontation', 'Scattered commitments'],
    interests: ['Trade, logistics, aviation & law', 'Diplomacy, media & independent consulting', 'Music & wellness'],
    avoidSubstances: ['Smoking, vaping & air pollutants', 'Excess cold carbonated drinks', 'Alcohol'],
    birthDosh: { name: 'No Major Birth Dosh', severity: 'none', note: 'Balanced star; cultivating steady roots strengthens Swati’s natural freedom.' },
    baseDaan: 'Black sesame, coconut, or clean air/tree planting initiative on Saturday.',
  },
  Vishakha: {
    name: 'Vishakha', symbol: 'Triumphal Arch', deity: 'Indra-Agni',
    yoniAnimal: 'Tiger (Vyaghra)', yoniPair: 'Male Tiger', sacredTree: 'Wood Apple / Kaith (Limonia acidissima)',
    botanicalNote: 'Hardy fruit tree symbolizing persistent goal attainment', gana: 'Rakshasa',
    pros: ['Laser-focused ambition and tenacity', 'Persuasive speech and strategic alliances', 'Courageous endurance'],
    cons: ['Obsessive rivalry or envy', 'Impatience with obstacles', 'Burning bridges to win'],
    interests: ['Politics, law, sales & negotiations', 'Sports, science & research leadership', 'Public speaking'],
    avoidSubstances: ['Excess alcohol & heated spicy foods', 'Aggression-inducing stimulants', 'Tobacco'],
    birthDosh: { name: 'Dual-Purpose Intensity', severity: 'mild', note: 'Strong desire-energy across Libra–Scorpio; classically advises humility and ethical restraint.' },
    baseDaan: 'Yellow gram (chana dal), saffron/turmeric, bananas, or educational support on Thursday.',
  },
  Anuradha: {
    name: 'Anuradha', symbol: 'Lotus / Staff', deity: 'Mitra',
    yoniAnimal: 'Deer (Mriga)', yoniPair: 'Female Deer', sacredTree: 'Spanish Cherry (Maulshree / Mimusops elengi)',
    botanicalNote: 'Fragrant evergreen tree linked to devotion and steady friendship', gana: 'Deva',
    pros: ['Deep loyalty, organizational skill & grit', 'Ability to harmonize opposing teams', 'Thrives far from birthplace'],
    cons: ['Suppressing personal hurt until burnout', 'Occasional jealousy in close bonds', 'Melancholy isolation'],
    interests: ['International business & research', 'Mathematics, data, music & occult science', 'Community networks'],
    avoidSubstances: ['Heavy stale foods & excess alcohol', 'Depressant substances', 'Excess night-time salt'],
    birthDosh: { name: 'No Major Birth Dosh', severity: 'none', note: 'Auspicious for alliances, devotion, and sustained achievement.' },
    baseDaan: 'Black sesame, mustard oil, blue/dark cloth, or feeding birds on Saturday.',
  },
  Jyeshtha: {
    name: 'Jyeshtha', symbol: 'Earring / Umbrella', deity: 'Indra',
    yoniAnimal: 'Deer (Mriga)', yoniPair: 'Male Deer', sacredTree: 'Pine / Chir (Pinus roxburghii)',
    botanicalNote: 'High-altitude protective conifer symbolizing seniority and vigil', gana: 'Rakshasa',
    pros: ['Sharp tactical intellect and crisis leadership', 'Strong protective instinct for family', 'Self-made mastery'],
    cons: ['Over-controlling or suspicious under stress', 'Quick temper when authority is questioned', 'Isolation at the top'],
    interests: ['Executive strategy, defense & policing', 'Investigative journalism, surgery & coding', 'Finance & risk'],
    avoidSubstances: ['Alcohol, smoking & sharp narcotics', 'Overly hot/fermented foods', 'Sleep-depriving stimulants'],
    birthDosh: { name: 'Gandmool Dosh (Mercury)', severity: 'significant', note: 'End of Scorpio (water) before Sagittarius (fire). Traditional Gandmool Shanti puja advised, especially in the 4th pada.' },
    baseDaan: 'Green moong dal, copper/emerald-toned items, or support for siblings/elders on Wednesday.',
  },
  Mula: {
    name: 'Mula', symbol: 'Tied Roots', deity: 'Nirriti',
    yoniAnimal: 'Dog (Shwan)', yoniPair: 'Male Dog', sacredTree: 'Sal Tree (Shorea robusta)',
    botanicalNote: 'Deep-rooted timber tree symbolizing foundational truth', gana: 'Rakshasa',
    pros: ['Relentless drive to uncover root causes', 'Philosophical depth and fearless honesty', 'Resilience after loss'],
    cons: ['Abruptly tearing down stable structures', 'Harsh candor', 'Periods of feeling uprooted'],
    interests: ['Root-cause science, AI & medicine', 'Philosophy, law & investigative work', 'Herbalism & metaphysics'],
    avoidSubstances: ['Intoxicants, narcotics & raw toxins', 'Junk/chemically preserved food', 'Extreme fasting without guidance'],
    birthDosh: { name: 'Gandmool Dosh (Ketu)', severity: 'significant', note: 'Deepest Gandmool junction (Scorpio–Sagittarius). Traditional Gandmool Shanti (27th-day puja) is strongly recommended by classical Jyotish texts.' },
    baseDaan: 'Warm blankets, seven-grain mixture (satnaja), sesame, or temple/charity service on Tuesday/Saturday.',
  },
  'Purva Ashadha': {
    name: 'Purva Ashadha', symbol: 'Winnowing Fan / Tusk', deity: 'Apas (Waters)',
    yoniAnimal: 'Monkey (Vanara)', yoniPair: 'Male Monkey', sacredTree: 'Rattan / Vetasa (Calamus rotang)',
    botanicalNote: 'Water-loving reed symbolizing invincible persistence', gana: 'Manushya',
    pros: ['Unshakeable conviction and persuasive grace', 'Love for purification and renewal', 'Strong aesthetic pride'],
    cons: ['Stubborn refusal to admit error', 'Over-confidence in debates', 'Impatience with compromise'],
    interests: ['Law, public speaking & philosophy', 'Shipping, hydrology & travel', 'Arts, fashion & education'],
    avoidSubstances: ['Excess alcohol & sugary beverages', 'Impure water or damp stale foods', 'Smoking'],
    birthDosh: { name: 'No Major Birth Dosh', severity: 'none', note: 'Powerful star of declared victory; tempering pride brings lasting stability.' },
    baseDaan: 'White cloth, rice, pure drinking water setup (pyau), or sweets on Friday.',
  },
  'Uttara Ashadha': {
    name: 'Uttara Ashadha', symbol: 'Elephant Tusk / Plank', deity: 'Vishwadevas',
    yoniAnimal: 'Mongoose (Nakula)', yoniPair: 'Male Mongoose', sacredTree: 'Jackfruit (Kathal / Artocarpus heterophyllus)',
    botanicalNote: 'Abundant, sturdy tree symbolizing enduring dharma', gana: 'Manushya',
    pros: ['Uncompromising integrity and long-term patience', 'Natural respect and ethical authority', 'Enduring success'],
    cons: ['Loneliness from high personal standards', 'Slow to start without full certainty', 'Emotional reserve'],
    interests: ['Public administration, law & ethics', 'Architecture, science & academia', 'Large-scale infrastructure'],
    avoidSubstances: ['Excess salt, alcohol & heavy fried meals', 'Artificial stimulants', 'Late-night eating'],
    birthDosh: { name: 'No Major Birth Dosh', severity: 'none', note: 'Highly auspicious for permanent achievements and leadership.' },
    baseDaan: 'Wheat, jaggery, copper, or donating food to shelters on Sunday.',
  },
  Shravana: {
    name: 'Shravana', symbol: 'Ear / Three Footprints', deity: 'Vishnu',
    yoniAnimal: 'Monkey (Vanara)', yoniPair: 'Female Monkey', sacredTree: 'Crown Flower (Aak / Calotropis gigantea)',
    botanicalNote: 'Traditional solar/Shiva shrub associated with endurance', gana: 'Deva',
    pros: ['Extraordinary listening and learning capacity', 'Orderly organizational memory', 'Calm devotion to duty'],
    cons: ['Sensitivity to gossip or criticism', 'Over-caution delaying bold moves', 'Internalizing unspoken stress'],
    interests: ['Teaching, audio/media & languages', 'Counseling, research & software systems', 'Travel & tradition'],
    avoidSubstances: ['Excess cold damp drinks & dairy at night', 'Noise overload / sensory fatigue', 'Alcohol'],
    birthDosh: { name: 'No Major Birth Dosh', severity: 'none', note: 'Auspicious star of learning, listening, and preservation.' },
    baseDaan: 'White rice, milk, books, or supporting hearing/education charities on Monday.',
  },
  Dhanishta: {
    name: 'Dhanishta', symbol: 'Drum (Damaru)', deity: 'Vasus',
    yoniAnimal: 'Lion (Simha)', yoniPair: 'Female Lion', sacredTree: 'Shami Tree (Prosopis cineraria)',
    botanicalNote: 'Sacred desert tree symbolizing resilience and wealth', gana: 'Rakshasa',
    pros: ['Rhythmic timing, discipline & resourcefulness', 'Musical, athletic & financial aptitude', 'Ambitious drive'],
    cons: ['Emotional detachment or bluntness', 'Over-focus on achievement over warmth', 'Restlessness'],
    interests: ['Music, rhythm, sports & engineering', 'Real estate, finance & asset management', 'Group leadership'],
    avoidSubstances: ['Alcohol, tobacco & aggressive stimulants', 'Excess red/fried spicy foods', 'Sleep deprivation'],
    birthDosh: { name: 'Panchak Consideration (Later Half)', severity: 'mild', note: 'Last two padas (Aquarius) enter Panchak. Not a harmful birth dosh, though discipline in relationships is traditionally emphasized.' },
    baseDaan: 'Red lentils, copper, or music/sports gear for youth on Tuesday.',
  },
  Shatabhisha: {
    name: 'Shatabhisha', symbol: 'Empty Circle (100 Physicians)', deity: 'Varuna',
    yoniAnimal: 'Horse (Ashwa)', yoniPair: 'Female Horse', sacredTree: 'Kadamba (Neolamarckia cadamba)',
    botanicalNote: 'Fragrant water-linked tree symbolizing healing and cosmic order', gana: 'Rakshasa',
    pros: ['Independent visionary thinker and healer', 'Honest, principled & deeply analytical', 'Thrives solving rare problems'],
    cons: ['Severe isolation or stubborn aloofness', 'Tendency to hide vulnerability', 'Mood swings'],
    interests: ['Medicine, astronomy & physics', 'Biotech, software & systems research', 'Healing & solitary study'],
    avoidSubstances: ['Alcohol, drugs & sedatives (high sensitivity)', 'Processed toxins', 'Excess caffeine'],
    birthDosh: { name: 'Panchak Star (Varuna)', severity: 'mild', note: 'Falls inside the 5-star Panchak band; classically calls for transparent ethics and steering clear of intoxicants.' },
    baseDaan: 'Black sesame, mustard oil, medicines for the needy, or clean water charity on Saturday.',
  },
  'Purva Bhadrapada': {
    name: 'Purva Bhadrapada', symbol: 'Sword / Two-Faced Man', deity: 'Aja Ekapada',
    yoniAnimal: 'Lion (Simha)', yoniPair: 'Male Lion', sacredTree: 'Mango (Aam / Mangifera indica)',
    botanicalNote: 'Sacred auspicious tree symbolizing endurance and transformation', gana: 'Manushya',
    pros: ['Intense spiritual courage and intellect', 'Ability to sacrifice for big ideals', 'Compelling writer/orator'],
    cons: ['Cynicism or dark pessimism under pressure', 'All-or-nothing temperament', 'Sharp outbursts'],
    interests: ['Philosophy, occult sciences & research', 'Crisis management, teaching & writing', 'Social reform'],
    avoidSubstances: ['Alcohol, narcotics & extreme diets', 'Overly fiery/fermented foods', 'Tobacco'],
    birthDosh: { name: 'Panchak Star', severity: 'mild', note: 'Part of Panchak; cultivating steadiness and grounded sleep routines prevents mental overload.' },
    baseDaan: 'Yellow lentils (chana dal), turmeric, bananas, or temple lighting on Thursday.',
  },
  'Uttara Bhadrapada': {
    name: 'Uttara Bhadrapada', symbol: 'Twin Legs / Serpent of Depth', deity: 'Ahir Budhnya',
    yoniAnimal: 'Cow (Go)', yoniPair: 'Female Cow', sacredTree: 'Neem (Azadirachta indica)',
    botanicalNote: 'Purifying bitter medicinal tree symbolizing wisdom and restraint', gana: 'Manushya',
    pros: ['Deep calm, patience & spiritual maturity', 'Sound judgment in long-term crises', 'Quiet generosity'],
    cons: ['Over-retreat or inertia', 'Carrying unspoken grief', 'Slow to assert self-interest'],
    interests: ['Meditation, counseling & academia', 'Nonprofits, finance & deep research', 'Healing arts'],
    avoidSubstances: ['Heavy damp sweets & cold drinks', 'Sedating intoxicants', 'Stale food'],
    birthDosh: { name: 'Panchak Star (Stabilizing)', severity: 'mild', note: 'Final balancing star of Panchak; generally steady, kind, and resilient.' },
    baseDaan: 'Black sesame, warm dark blankets, neem/tree care, or food for shelters on Saturday.',
  },
  Revati: {
    name: 'Revati', symbol: 'Fish / Drum', deity: 'Pushan',
    yoniAnimal: 'Elephant (Gaja)', yoniPair: 'Female Elephant', sacredTree: 'Mahua (Madhuca longifolia)',
    botanicalNote: 'Nourishing forest tree symbolizing safe passage and compassion', gana: 'Deva',
    pros: ['Deep empathy, artistic grace & protective warmth', 'Intuitive synthesis of complex ideas', 'Clean conscience'],
    cons: ['Over-absorption of others’ emotions', 'Idealism that overlooks practical limits', 'Self-doubt'],
    interests: ['Arts, film, music & healing', 'Travel, marine studies & animal care', 'Astrology & spirituality'],
    avoidSubstances: ['Alcohol, sleeping pills & escapist intoxicants', 'Overly sugary/mucus-forming foods', 'Chemical perfumes'],
    birthDosh: { name: 'Gandmool Dosh (Mercury)', severity: 'significant', note: 'Final star of the zodiac (Pisces–Aries junction). Traditional Gandmool Shanti puja is classically advised, especially in the 4th pada.' },
    baseDaan: 'Green moong dal, fodder for fish/animals, books, or support for travelers on Wednesday.',
  },
};

export interface DaanRecommendation {
  category: string;
  trigger: string;
  remedy: string;
  day: string;
  priority: 'high' | 'medium' | 'standard';
}

const PLANET_DAAN: Record<string, { item: string; day: string }> = {
  Sun: { item: 'Wheat, jaggery, copper vessel, or red lentils (masoor dal)', day: 'Sunday' },
  Moon: { item: 'White rice, milk, curd, pure drinking water, or white cloth', day: 'Monday' },
  Mars: { item: 'Red lentils (masoor dal), jaggery, red cloth, or sweets for laborers', day: 'Tuesday' },
  Mercury: { item: 'Green moong dal, spinach/fodder for cows, notebooks, or pens for students', day: 'Wednesday' },
  Jupiter: { item: 'Chana dal (yellow gram), turmeric, bananas, yellow cloth, or educational books', day: 'Thursday' },
  Venus: { item: 'White rice, sugar/kheer, curd, cotton clothing, or fragrance/soap', day: 'Friday' },
  Saturn: { item: 'Black sesame, mustard oil, black urad dal, iron utensil, or warm dark blanket', day: 'Saturday' },
  Rahu: { item: 'Coconut, black/blue blanket, seven-grain mixture (satnaja), or shelter food', day: 'Saturday' },
  Ketu: { item: 'Multi-colored blanket, sesame seeds, or food for stray dogs/animals', day: 'Tuesday' },
};

const CONJUNCTION_RULES: Array<{
  a: string;
  b: string;
  name: string;
  remedy: string;
  day: string;
  priority: 'high' | 'medium';
}> = [
  { a: 'Saturn', b: 'Rahu', name: 'Shrapit Yoga (Sa + Ra)', remedy: 'Donate black urad dal, mustard oil, and cooked meals to elders or sanitation workers.', day: 'Saturday', priority: 'high' },
  { a: 'Jupiter', b: 'Rahu', name: 'Guru-Chandal Yoga (Ju + Ra)', remedy: 'Donate yellow gram (chana dal), turmeric, and study books to students or teachers.', day: 'Thursday', priority: 'high' },
  { a: 'Mars', b: 'Rahu', name: 'Angarak Yoga (Ma + Ra)', remedy: 'Donate red lentils, jaggery, and clean water or blood donation when eligible.', day: 'Tuesday', priority: 'high' },
  { a: 'Moon', b: 'Rahu', name: 'Grahan Yoga (Mo + Ra)', remedy: 'Donate white rice, coconut, and milk; serve clean drinking water.', day: 'Monday', priority: 'high' },
  { a: 'Moon', b: 'Ketu', name: 'Grahan Yoga (Mo + Ke)', remedy: 'Donate multi-colored blanket, rice, or milk to charitable shelters.', day: 'Monday', priority: 'high' },
  { a: 'Sun', b: 'Rahu', name: 'Surya-Grahan Yoga (Su + Ra)', remedy: 'Donate wheat, jaggery, and copper; assist elders with basic healthcare.', day: 'Sunday', priority: 'high' },
  { a: 'Sun', b: 'Saturn', name: 'Surya-Shani Conjunction (Su + Sa)', remedy: 'Donate wheat on Sunday and black sesame/mustard oil on Saturday; cultivate harmony with father/mentors.', day: 'Saturday / Sunday', priority: 'high' },
  { a: 'Mars', b: 'Saturn', name: 'Dwandwa Yoga (Ma + Sa)', remedy: 'Donate red lentils or warm meals to manual workers and avoid sharp anger.', day: 'Tuesday / Saturday', priority: 'medium' },
  { a: 'Moon', b: 'Saturn', name: 'Vish Yoga (Mo + Sa)', remedy: 'Donate milk/rice on Monday and warm dark clothing or sesame on Saturday.', day: 'Monday / Saturday', priority: 'high' },
  { a: 'Venus', b: 'Saturn', name: 'Shukra-Shani Amalgamation (Ve + Sa)', remedy: 'Donate white cloth or food on Friday and mustard oil/iron on Saturday.', day: 'Friday / Saturday', priority: 'medium' },
  { a: 'Mercury', b: 'Rahu', name: 'Jada / Tech-Intellect Yoga (Me + Ra)', remedy: 'Donate green moong dal, stationery, and books for underprivileged students.', day: 'Wednesday', priority: 'medium' },
];

export function computeDaanRecommendations(chart: ChartData): DaanRecommendation[] {
  const recs: DaanRecommendation[] = [];
  const moon = chart.planets.find((p) => p.id === 'Moon')!;
  const profile = NAKSHATRA_PROFILES[moon.nakshatra];

  // 1. Janma Nakshatra Daan
  if (profile) {
    recs.push({
      category: 'Janma Nakshatra',
      trigger: `${moon.nakshatra} (Lord: ${moon.nakLord})`,
      remedy: profile.baseDaan,
      day: PLANET_DAAN[moon.nakLord]?.day ?? 'Monday',
      priority: profile.birthDosh.severity === 'significant' ? 'high' : 'standard',
    });
  }

  // 2. Lagna & Lagna Lord
  const ascLord = chart.ascendant.signLord;
  const ascLordPlanet = chart.planets.find((p) => p.id === ascLord);
  if (ascLordPlanet && PLANET_DAAN[ascLord]) {
    const isDusthana = [6, 8, 12].includes(ascLordPlanet.house);
    recs.push({
      category: 'Lagna & Lagna Lord',
      trigger: `${chart.ascendant.signName} Lagna → Lord ${ascLord} in H${ascLordPlanet.house}${isDusthana ? ' (Dusthana)' : ''}`,
      remedy: PLANET_DAAN[ascLord].item,
      day: PLANET_DAAN[ascLord].day,
      priority: isDusthana ? 'high' : 'standard',
    });
  }

  // 3. Planets in Dusthana Houses (6, 8, 12) or Debilitated / Combust
  const navagrahas = chart.planets.filter((p) => p.group === 'Navagraha');
  for (const p of navagrahas) {
    if (p.dignity === 'Debilitated' && PLANET_DAAN[p.id]) {
      recs.push({
        category: 'Debilitated Planet',
        trigger: `${p.id} debilitated in ${p.signName} (H${p.house})`,
        remedy: PLANET_DAAN[p.id].item,
        day: PLANET_DAAN[p.id].day,
        priority: 'high',
      });
    } else if ([6, 8, 12].includes(p.house) && PLANET_DAAN[p.id]) {
      recs.push({
        category: `House ${p.house} Placement`,
        trigger: `${p.id} in ${p.signName} (H${p.house}, Lord: ${p.signLord})`,
        remedy: PLANET_DAAN[p.id].item,
        day: PLANET_DAAN[p.id].day,
        priority: 'medium',
      });
    }
  }

  // 4. Planetary Amalgamations (Same-House Conjunctions)
  for (const rule of CONJUNCTION_RULES) {
    const pa = navagrahas.find((p) => p.id === rule.a);
    const pb = navagrahas.find((p) => p.id === rule.b);
    if (pa && pb && pa.signIdx === pb.signIdx) {
      const sign = SIGNS[pa.signIdx].name;
      recs.push({
        category: 'Planetary Amalgamation',
        trigger: `${rule.name} in ${sign} (H${pa.house})`,
        remedy: rule.remedy,
        day: rule.day,
        priority: rule.priority,
      });
    }
  }

  // Sort high priority first
  const rank = { high: 0, medium: 1, standard: 2 };
  return recs.sort((a, b) => rank[a.priority] - rank[b.priority]);
}
