export interface Lesson {
  id: string;
  title: string;
  summary: string;
  content: string; // detailed markdown text to read
  xp: number;
}

export interface CourseQuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string; // e.g., '25 mins'
  xpReward: number;
  badgeName: string;
  category: string;
  lessons: Lesson[];
  quizQuestions: CourseQuizQuestion[];
}

export const SUSTAINABILITY_COURSES: Course[] = [
  {
    id: 'course_climate_basics',
    title: 'Climate Change Basics',
    description: 'Understand the core science of greenhouse gases, global warming thresholds, and atmospheric carbon ratios.',
    category: 'Climate Science',
    thumbnail: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=500',
    difficulty: 'Beginner',
    duration: '20 mins',
    xpReward: 150,
    badgeName: 'Climate Science Graduate',
    lessons: [
      {
        id: 'lesson_cb_1',
        title: 'The Greenhouse Effect Explained',
        summary: 'Explore how Solar radiation penetrates the atmosphere and is captured as thermal energy by trace gases.',
        content: `### The Planetary Thermal Blanket

To understand climate change, we must first understand the natural **Greenhouse Effect**. Our atmosphere is composed of 78% Nitrogen, 21% Oxygen, and small amounts of "greenhouse gases" including Carbon Dioxide (CO₂), Methane (CH₄), Water Vapor (H₂O), and Nitrous Oxide (N₂O).

When solar energy reaches the Earth:
1. Some radiation is immediately reflected back into space by ice caps and clouds.
2. The remaining energy is absorbed by the Earth's surface, heating it.
3. The warmed surface radiates this energy back outward in the form of **infrared radiation (heat)**.
4. Instead of escaping directly to space, greenhouse gases absorb and re-emit this heat in all directions, warming the planet to an average temperature of 15°C.

Without this natural thermal blanket, Earth's average surface temperature would be a freezing **-18°C**, rendering it uninhabitable for modern ecosystems.

However, human industrialization—primarily burning fossil fuels (coal, oil, gas) since the 1750s—has rapidly increased the concentrations of these gases, thickening the thermal blanket and trapping excess warmth.`,
        xp: 30
      },
      {
        id: 'lesson_cb_2',
        title: 'Carbon Dioxide & Parts-Per-Million (PPM)',
        summary: 'How atmospheric CO2 proportions have risen from ice-age baselines to historic modern thresholds.',
        content: `### Measuring the Carbon Canopy

Scientists monitor the thickness of our carbon canopy using a unit called **Parts Per Million (PPM)**. Carbon dioxide (CO₂) is the primary driver of anthropogenic warming due to its vast abundance and lengthy atmospheric lifetime of up to hundreds of years.

Key Carbon Thresholds:
* **Pre-Industrial Baseline**: For over 800,000 years, atmospheric CO₂ concentrations never exceeded **280 PPM** during peak warm interglacial cycles.
* **1958 Keeling Curve**: When continuous records began at Mauna Loa Observatory, levels hovered at **315 PPM**.
* **The Modern Anthropocene**: Today, global averages have surged past **424 PPM**, rising at an unprecedented rate of roughly **2.4 PPM per year**.

This rapid increase aligns with the combustion of fossil fuels for power generation, heavy transportation systems, and metallurgical industries. It causes a cascading thermal anomaly, heating oceans, destabilizing polar vortex patterns, and leading to intense droughts and storm surges globally. Implementing localized mitigation actions is the definitive key to flattening this curve.`,
        xp: 30
      }
    ],
    quizQuestions: [
      {
        id: 1,
        question: 'What would Earth\'s average global temperature be without any natural greenhouse gases?',
        options: ['15°C', '0°C', '-18°C', '-50°C'],
        correctIndex: 2,
        explanation: 'Without the greenhouse effect, all thermal infrared radiation would escape back into space, lowering average surface temperatures to a freezing -18°C.'
      },
      {
        id: 2,
        question: 'What is the current approximate part-per-million (PPM) concentration of CO2 in our atmosphere?',
        options: ['280 PPM', '350 PPM', '424 PPM', '550 PPM'],
        correctIndex: 2,
        explanation: 'Atmospheric CO2 passed 420 PPM recently, representing a massive surge from the 280 PPM pre-industrial baseline.'
      }
    ]
  },
  {
    id: 'course_zero_waste',
    title: 'Zero Waste Living',
    description: 'Master the circular economy rules: refuse, reduce, reuse, repurpose, and compost to eradicate municipal waste.',
    category: 'Waste Reduction',
    thumbnail: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=500',
    difficulty: 'Beginner',
    duration: '15 mins',
    xpReward: 120,
    badgeName: 'Zero Waste Ambassador',
    lessons: [
      {
        id: 'lesson_zw_1',
        title: 'The Circular Economy & The 5 Rs',
        summary: 'Learn why recycling is not enough: prioritizing upstream actions to preserve natural capital.',
        content: `### Moving Beyond the Recycling Bin

For decades, public messaging prioritized "recycling" as the ultimate response to waste. However, standard recycling is energy-intensive, and plastic degradation means most plastics are actually **downcycled** into lower-grade fibers, eventually entering landfills anyway.

The **Zero Waste** philosophy advocates for a **Circular Economy**—an economic design aimed at eliminating waste through continuous use of resources, mimicking natural nutrient loops.

To achieve this, we follow the **5 Rs** in strict order of importance:
1. **Refuse**: Decline single-use plastics, plastic-wrapped goods, flyers, and disposable containers. Say no upstream!
2. **Reduce**: Curb consumption. Buy only essentials, opt for bulk whole foods, and minimize toxic products.
3. **Reuse**: Exchange single-use items for durable equivalents (e.g., canvas grocery totes, steel bottles, reusable beeswax wraps).
4. **Rot**: Form compost habits to convert food scraps into nutrient-dense farm loam, sealing carbon in local biology.
5. **Recycle**: Use as a final failsafe for clean metal, glass, and paper—only when the previous four steps fail.`,
        xp: 30
      },
      {
        id: 'lesson_zw_2',
        title: 'Combating Microplastics & Packaging',
        summary: 'Understand the hidden chemical and ecological hazards of single-use thermoplastic polymers.',
        content: `### The Microplastic Cascade

Every year, humanity generates over **380 million metric tons of plastic**. Only 9% of all plastic ever manufactured has been recycled. The rest disintegrates very slowly over 400+ years.

As plastic breaks down via solar UV radiation, mechanical wind actions, and moisture, it does not disappear. Instead, it fractures into **microplastics** (particles smaller than 5 millimeters in size).

Microplastics now saturate:
- Agricultural topsoil
- Direct deep-ocean marine water
- Bottled and municipal drinking tap water
- Human lungs and bloodstream networks

By refusing polystyrene boxes, carrying custom produce net pouches, choosing wood products over plastic, and storing leftovers in glass jars, you prevent synthetic polymers from fragmenting into microplastic food webs.`,
        xp: 30
      }
    ],
    quizQuestions: [
      {
        id: 1,
        question: 'Which of the 5 Rs is the absolute most effective upstream action to reduce municipal waste?',
        options: ['Recycle', 'Reduce', 'Rot', 'Refuse'],
        correctIndex: 3,
        explanation: 'Refusing single-use materials stops waste from entering the consumption cycle entirely, preventing manufacturing emissions.'
      },
      {
        id: 2,
        question: 'Approximately what percentage of all plastic ever produced has been successfully recycled?',
        options: ['9%', '30%', '50%', '75%'],
        correctIndex: 0,
        explanation: 'Only about 9% of the world’s plastic waste has been recycled due to complexity, sorting errors, and lack of processing centers.'
      }
    ]
  },
  {
    id: 'course_renewable_energy',
    title: 'Renewable Energy Fundamentals',
    description: 'Learn the principles of solar photovoltaic capture, wind kinetic turbines, and storage battery micro-grids.',
    category: 'Clean Energy',
    thumbnail: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?w=500',
    difficulty: 'Intermediate',
    duration: '25 mins',
    xpReward: 200,
    badgeName: 'Clean Grid Pioneer',
    lessons: [
      {
        id: 'lesson_re_1',
        title: 'Photovoltaic (PV) Solar Capture',
        summary: 'How silicon semiconductor devices transform atmospheric photons into direct current electricity.',
        content: `### Photons to Power: Solar Silicon Science

Solar photovoltaic (PV) modules leverage the **photovoltaic effect** to capture carbon-free solar energy. Modern panels are manufactured using layers of doped silicon semiconductors:

1. **Silicon Semiconductor Layering**: Silicon cells are infused with impurities—Phosphorus (generating a negative top charge layer) and Boron (generating a positive bottom charge layer). This creates an active internal electric field.
2. **Photon Penetration**: When solar photons strike the top surface, they transfer energy to silicon valence electrons, dislodging them from atoms.
3. **Current Generation**: The built-in electric field pulls these liberated free electrons into an external circuit, generating **Direct Current (DC)** electricity.
4. **Grid Inversion**: A heavy utility appliance, the **Inverter**, transforms this DC flow into **Alternating Current (AC)** used to run domestic electronics.

By linking small household roof arrays, individuals actively displace carbon-heavy coal-fired peak grid loads. Today, PV cells combined with battery backup form highly resilient power buffers.`,
        xp: 40
      },
      {
        id: 'lesson_re_2',
        title: 'Wind Energy Kinetics & Utility Battery Storage',
        summary: 'Converting kinetic airflow into mechanical alternator drive, backed by lithium storage batteries.',
        content: `### Harvesting Atmospheric Airflow

Wind turbines capture kinetic energy from ocean thermal pressure variations and atmospheric winds, turning massive rotor blades around a rotor hub linked directly to an electric generator.

* **Aerodynamic Blade Design**: Airflow pressure differences cause aerodynamic lift, spinning carbon-fiber blades.
* **Magnetic Generator**: The spinning drives a low-speed shaft linked to a gearbox, which accelerates rotation to run a permanent-magnet alternator, converting torque to clean electricity.

**The Intermittency Failsafe**: Because wind does not blow at identical speeds, utility scale grids install **Lithium Iron Phosphate (LFP) energy storage buffers**. Storage systems capture excess daylight wind and solar generation, discharging the energy smoothly during nighttime peaks, ensuring 100% stable, carbon-free energy utility.`,
        xp: 40
      }
    ],
    quizQuestions: [
      {
        id: 1,
        question: 'What device is required to convert Direct Current (DC) from solar panels into Alternating Current (AC) used in typical homes?',
        options: ['Transformer', 'Inverter', 'Alternator', 'Capacitor'],
        correctIndex: 1,
        explanation: 'An Inverter converts DC power generated by solar panels and stored in batteries into standard AC electricity.'
      },
      {
        id: 2,
        question: 'Why are large-scale lithium iron phosphate (LFP) batteries coupled with renewable wind/solar farms?',
        options: ['To cool the generator shafts', 'To buffer electricity output and solve clean energy intermittency', 'To convert solar light to heat', 'They are cheaper than steel foundations'],
        correctIndex: 1,
        explanation: 'Batteries buffer excess electricity when wind/solar output peaks, discharging it when clean generation falls, making renewables reliable.'
      }
    ]
  },
  {
    id: 'course_sustainable_transportation',
    title: 'Sustainable Transportation',
    description: 'De-congest our air. Calculate the massive difference between gasoline combustion and electric multi-passenger transit.',
    category: 'Clean Transit',
    thumbnail: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=500',
    difficulty: 'Intermediate',
    duration: '22 mins',
    xpReward: 160,
    badgeName: 'Transit Modernist',
    lessons: [
      {
        id: 'lesson_st_1',
        title: 'Car Combustion and Atmospheric Volatiles',
        summary: 'Explore the high volumetric output of CO2 and nitrogen particulates from typical internal combustion engines.',
        content: `### Inside Carbon Combustion

Internal Combustion Vehicles (ICEs) burn refined hydrocarbons (octane gasoline or diesel fuel) to drive pistons. This chemical process releases a heavy volume of gaseous effluents:

* **Carbon Dioxide (CO₂)**: Burning 1 liter of gasoline combines hydrocarbon chains with atmospheric oxygen, releasing **2.3 kilograms** of gaseous CO₂ straight from tailpipes. It sounds paradoxical that a 1-liter fuel container can yield over 2kg of gas, but it occurs because carbon absorbs heavy oxygen atoms.
* **Nitrogen Oxides (NOx)**: Extreme combustion heat oxidizes atmospheric nitrogen, forming NOx compounds that lock city lanes in acidic toxic smog.
* **Micro-particulate Exhaust (PM2.5)**: Tailpipe particulates and friction from brake pads generate fine soot, aggravating regional lung health questions.

Active cycling and suburban train networks require zero fossil-fuel combustion per passenger, preventing millions of tons of municipal carbon output.`,
        xp: 35
      },
      {
        id: 'lesson_st_2',
        title: 'Electrified Public Transit & Rail',
        summary: 'Why rapid mass transit and metropolitan rail networks are the absolute green standard.',
        content: `### The Mass Transit Efficiency Peak

A traditional single-passenger ICE vehicle weighs around 1,500 kilograms, carrying just 80 kilograms of person. That represents an incredibly low weight-to-payload energy efficiency (about 5%).

**Suburban Electric Rail & Transit Systems**:
- Mass passenger lines move up to **70,000 citizens per hour** over crowded trackways.
- They utilize central renewable utility electrical lines, avoiding private battery weight overhead.
- Mass travel reduces carbon output per passenger-kilometer to a fraction (under 15 grams of scale CO2), compared to 180+ grams emitted during typical single gasoline SUV vehicle highway commutes.
- Urban active biking micro-mobility lanes augment rail lines by bridging first-last mile transit.`,
        xp: 35
      }
    ],
    quizQuestions: [
      {
        id: 1,
        question: 'Approximately how much carbon dioxide gas is released by burning a single liter of gasoline?',
        options: ['0.5 kg', '1.1 kg', '2.3 kg', '10.0 kg'],
        correctIndex: 2,
        explanation: 'Each liter of combusted petroleum binds carbon to heavy atmospheric oxygen, synthesizing roughly 2.3 kg of gaseous CO2.'
      },
      {
        id: 2,
        question: 'Why is public electric subway or light rail considered the green gold standard?',
        options: ['It uses diesel backup motors', 'It moves thousands of passengers simultaneously with zero direct combustion tailpipes', 'It does not require bridges', 'It increases highway car volume'],
        correctIndex: 1,
        explanation: 'Subway rail lines move immense numbers of passengers using efficient, direct electricity, completely bypassing combustion engines.'
      }
    ]
  },
  {
    id: 'course_home_habits',
    title: 'Eco-Friendly Home Habits',
    description: 'Transform your dwelling into an thermal efficient green shelter. Tackle vampire power and insulate smartly.',
    category: 'Home Efficiency',
    thumbnail: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=500',
    difficulty: 'Beginner',
    duration: '15 mins',
    xpReward: 110,
    badgeName: 'Green Shelter Steward',
    lessons: [
      {
        id: 'lesson_hh_1',
        title: 'Vampire Loads & Appliance Efficiency',
        summary: 'Eradicate household phantom currents and upgrade core appliance thermal performance.',
        content: `### Unmasking the Vampire Load

Even when home appliances are turned "off," their internal circuitry frequently draws active, phantom electric currents. This constant energy consumption is known as **Vampire/Standby Power**:

* **Standby Indicators**: Microwaves, smart television hubs, streaming boxes, computer setups, and cellphone wall bricks maintain constant active readiness.
* **Cumulative Impacts**: Globally, standby power account for roughly **10% of total residential electric grid utility**.
* **Simple Fixes**: Plugging active clusters (e.g., media desks or computer hubs) into **smart, master-switch power boards** lets you kill standby energy completely at night or during vacations.

When purchasing replacement appliances, verify compliance logos such as **Energy Star** or high efficiency alphabetical ranks (A+++). Upgrading refrigerators and cooling pumps saves up to 45% of monthly baseline electricity.`,
        xp: 30
      }
    ],
    quizQuestions: [
      {
        id: 1,
        question: 'What percentage of domestic electricity bills is typically lost due to standby "vampire" loads?',
        options: ['1%', '10%', '25%', '50%'],
        correctIndex: 1,
        explanation: 'Persistent standby vampire loads from active clocks and remote systems consume roughly 10% of residential electric power.'
      }
    ]
  },
  {
    id: 'course_carbon_reduction',
    title: 'Carbon Footprint Reduction',
    description: 'Calculate metrics, set up science-based carbon target allowances, and develop personalized offset paths.',
    category: 'Carbon Analytics',
    thumbnail: 'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?w=500',
    difficulty: 'Advanced',
    duration: '30 mins',
    xpReward: 250,
    badgeName: 'Carbon Analytics Certified',
    lessons: [
      {
        id: 'lesson_cr_1',
        title: 'Carbon Calculations: The Scope Framework',
        summary: 'Distinguish clearly between direct emissions (Scope 1), purchased power (Scope 2), and value chain impacts (Scope 3).',
        content: `### The Global Greenhouse Gas (GHG) Protocol

To reduce carbon systematically, environmental analytics systems group footprint metrics into three distinct corporate and personal classifications named **Scopes**:

1. **Scope 1 (Direct Emissions)**: Emissions occurring directly from sources owned or controlled by the user.
   - *Example*: Burning gasoline in your private sedan tailpipe, or combusting natural gas in your home boiler.
2. **Scope 2 (Indirect Emissions from Power)**: Emissions associated with downstream generation of purchased electric power, heat, or cooling.
   - *Example*: The coal-burning plant supplying kilowatt-hours to charge your appliances.
3. **Scope 3 (Extended Value Chain)**: All other indirect emissions linked to raw material manufacture, online shopping deliveries, flights on passenger planes, and trash decomposition.
   - *Example*: The shipping emissions of clothes ordered online or food transported from overseas.

Understanding these Scopes allows you to prioritize high-leverage offset behaviors. Reducing Scope 1 (ICE car usage) is the fastest way to curb direct personal climate impact!`,
        xp: 50
      }
    ],
    quizQuestions: [
      {
        id: 1,
        question: 'Which Scope of greenhouse gas emissions covers tailpipe combustion from a gasoline-powered car owned directly by the user?',
        options: ['Scope 1', 'Scope 2', 'Scope 3', 'Scope 4'],
        correctIndex: 0,
        explanation: 'Scope 1 covers all direct emissions from sources owned or controlled by the reporting entity, such as private car exhaust.'
      }
    ]
  },
  {
    id: 'course_recycling_mgmt',
    title: 'Recycling & Waste Management',
    description: 'Avoid basic sorting errors. Differentiate between organic fractions, recyclables, and thermal toxic wastes.',
    category: 'Waste Management',
    thumbnail: 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=500',
    difficulty: 'Beginner',
    duration: '15 mins',
    xpReward: 120,
    badgeName: 'Sorting Guru',
    lessons: [
      {
        id: 'lesson_rm_1',
        title: 'Municipal Solid Sorting Basics',
        summary: 'Learn the critical sorting standards of household plastics, organic fractions, and aluminum containers.',
        content: `### The Clean Waste Stream

Inaccurate waste sorting causes **contamination in recycling streams**, which results in entire loads of reusable materials being discarded into standard landfills.

To keep waste recovery clean, separate raw waste streams explicitly:
* **Aluminum and Steel Cans**: Clean metal is 100% infinitely recyclable. Wash off food residues to prevent microbial contamination.
* **Cellulose Paper and Cardboard**: Secure dry folders and flattened corrugated boxes. Wet or grease-stained cardboard (like pizza boxes) cannot be recycled because cooking oils weaken organic paper fibers.
* **Plastics Codes (1 to 7)**: Check recycling triangular stamps. Generally, only **Type 1 (PET)** and **Type 2 (HDPE)** (bottles, milk jugs) are highly recoverable. Flat film bags clog sorting machinery gears and should be composted, declined, or put in dedicated supermarket portals.`,
        xp: 30
      }
    ],
    quizQuestions: [
      {
        id: 1,
        question: 'Why are grease-covered cardboard containers (such as greasy pizza boxes) rejected by sorting centers?',
        options: ['They are too heavy', 'The oils cannot be separated, weakening paper pulp fiber during processing', 'The inks are highly radioactive', 'Cardboard is never recyclable'],
        correctIndex: 1,
        explanation: 'Cooking oil and grease weaken plant pulp fibers during cardboard processing, polluting clean glass/paper screens.'
      }
    ]
  },
  {
    id: 'course_green_tech',
    title: 'Green Technology Introduction',
    description: 'Explore green tech innovations: hydrogen transport fuel, smart thermostats, and solid-state heat pumps.',
    category: 'Green Tech',
    thumbnail: 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=500',
    difficulty: 'Advanced',
    duration: '35 mins',
    xpReward: 250,
    badgeName: 'Green Tech Specialist',
    lessons: [
      {
        id: 'lesson_gt_1',
        title: 'Thermal Heat Pumps vs Resistors',
        summary: 'How refrigerant cycles harvest ambient temperatures, yielding 400% heating efficiency.',
        content: `### Thermodynamic Heat Transfers

Traditional electric heaters use basic electrical resistance elements, converting 1 kWh of electricity into exactly 1 kWh of thermal environment heat (100% efficiency limits).

**High Efficiency Heat Pumps**:
- Instead of "generating" heat, heat pumps **transfer existing outdoor atmospheric heat** indoors using refrigerant compression cycles.
- Refrigerant fluid evaporates at extremely low external temperatures, capturing heat.
- A high density compressor pressurizes the warmed refrigerant gas, elevating its thermal potential.
- It then condenses indoors, releasing stored thermal heat.
- This active cycle delivers up to **4 kWh of indoor warmth per 1 kWh of electric power consumed**—an outstanding **400% Coefficient of Performance (COP)** rating.

Paired with intelligent thermostats, green buildings drastically curb city energy counts!`,
        xp: 50
      }
    ],
    quizQuestions: [
      {
        id: 1,
        question: 'Why do modern heat pumps achieve heat efficiencies of 300% to 400%?',
        options: ['They generate electric charge using gas', 'They rely on magnetic wind propulsion', 'They transfer existing outdoor atmospheric heat indoors instead of generating heat through resistance', 'They consume twice the power of heaters'],
        correctIndex: 2,
        explanation: 'Heat pumps do not create heat; they pump existing thermal energy from natural outdoor air into the room, magnifying utility input by 3 or 4 times.'
      }
    ]
  }
];

export interface EducationalArticle {
  id: string;
  title: string;
  category: 'Home Energy' | 'Sustainable Food' | 'Clean Transit' | 'Waste Reduction' | 'Climate News' | 'Lifestyle';
  readTime: string;
  summary: string;
  image: string;
  content: string;
  popular?: boolean;
  recommended?: boolean;
  trending?: boolean;
}

export const EDUCATIONAL_ARTICLES: EducationalArticle[] = [
  {
    id: 'art_vampire',
    title: 'Vampire Appliances: Unplugging the Phantom Energy Load',
    category: 'Home Energy',
    readTime: '3 min read',
    summary: 'Learn about domestic loads that silently drain power from wall outlets even when seemingly turned off.',
    image: 'https://images.unsplash.com/photo-1548345680-f5475ea5df84?w=500',
    content: 'Did you know that many consumer electronics continue consuming electric current even when fully shut down? This is known as vampire load or standby power draw. Things like gaming consoles, instant-boot microwave panels, TV standby lights, and wall chargers convert energy to heat 24/7. Simply using smart power strips can reduce household emissions by 250kg of CO2 per year!',
    trending: true,
    popular: true
  },
  {
    id: 'art_diet',
    title: 'Decarbonizing Your Diet: The Impact of Food Choice',
    category: 'Sustainable Food',
    readTime: '5 min read',
    summary: 'An exploration of local seasonal agriculture versus red meat emissions in our daily caloric intakes.',
    image: 'https://images.unsplash.com/photo-1505252585461-04db1bec846d?w=500',
    content: 'While buying regional food supports local growers, what we eat has a far larger emissions footprint than where it comes from. Produce flown across oceans has high delivery rates, but red ruminant meat generation requires vast tracts of water and feed, releasing enteric fermentation emissions. Adopting a plant-rich diet just three days a week reduces private food footprints by over 40% annually!',
    popular: true,
    recommended: true
  },
  {
    id: 'art_electric_mobility',
    title: 'Electric Vehicles vs mass rail: Breaking Down Lifecycle emissions',
    category: 'Clean Transit',
    readTime: '6 min read',
    summary: 'How electric transportation choices compete on grid intensity, lithium mining, and passenger densities.',
    image: 'https://images.unsplash.com/photo-1563720223185-11003d516935?w=500',
    content: 'Electric motorcars eliminate toxic urban tailpipe emissions, but a complete environmental analysis evaluates lifecycle manufacturing metrics and grid sources. An EV charged on a 100% coal electricity grid still carries a downstream carbon intensity. To achieve direct carbon neutralization, clean mass electric railways remain 4 times more efficient per passenger mile than private electric sedans, highlighting the importance of city rail planning.',
    recommended: true
  },
  {
    id: 'art_backyard_compost',
    title: 'How Composting Prevents Invisible Landfill Methane',
    category: 'Waste Reduction',
    readTime: '4 min read',
    summary: 'Get the exact science on why food scraps rotting in landfill plastic release methane, not carbon dioxide.',
    image: 'https://images.unsplash.com/photo-1599599810769-bcde5a160d32?w=500',
    content: 'When food scraps are bundled in plastic trash bags and compressed into heavy city dumps, oxygen cannot reach them. Anaerobic bacteria break down this organic compound, yielding Methane (CH4), which is 28 times more heat-trapping than CO2 over a 100-year timescale. Aerobic composting leaves compost piles open to oxygen, letting worms and bacteria decompose matters cleanly into soil loam with carbon dioxide equivalent of zero net atmospheric additions!',
    trending: true
  },
  {
    id: 'art_green_habits',
    title: '10 Simple Habits for a Carbon-Neutral Apartment',
    category: 'Lifestyle',
    readTime: '4 min read',
    summary: 'Simple structural changes, low-cost solar accessories, and thermal habits to implement immediately.',
    image: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=500',
    content: 'Living in an apartment shouldn\'t block sustainability wins. Start by switching all internal bulbs to LED variants—which consume 85% less current. Install thick thermal insulated window curtains to buffer hot sun and block outbound winter air. Place dynamic solar battery banks on window sills to charge portable electronic devices like tablets and phones purely from primary sunlight rays.',
    trending: true,
    recommended: true
  }
];
