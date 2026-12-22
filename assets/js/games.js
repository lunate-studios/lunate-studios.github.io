/*
  Lunate Studios: the game list, in the order of the stops on the road.

  This is the file to edit when a game changes or a new one ships.
  - Each game needs a universeId and placeId from Roblox (the placeId is the
    number in the game's roblox.com/games/<placeId> link).
  - "images" fill the popup. They live in assets/img/games/<slug>/.
  - "accent" colours the game's button, dot and light. Pick a light, strong
    colour: the text on it is near-black.
  - "repo" is the public code, or null when there isn't any.
  - The 3D scene is in road-scenes.js, under the same slug.
  - Play counts and favorites are NOT typed here. They come from stats.js,
    which `node tools/update-stats.mjs` refreshes from Roblox.
*/
window.LUNATE = {
  groupId: 261071327,
  communityUrl: "https://www.roblox.com/communities/261071327/Lunate-Studios",
  githubUrl: "https://github.com/suadalam",

  games: [
    {
      slug: "seal-a-driveway",
      name: "Seal A Driveway",
      universeId: 10638354731,
      placeId: 120014184236770,
      repo: null,
      genre: "Simulator",
      accent: "#f2c94c",
      tagline: "Pour the sealer, drag the squeegee, and turn every inch of asphalt glossy black.",
      description:
        "Grab a pail, pour the sealer and drag the squeegee until the whole driveway shines. Work the neighbourhood, then open the Estate District and the Megamart retail park, buying bigger rigs as you go. Coverage is real: every stroke counts and missed patches show.",
      features: [
        "Three districts: the neighbourhood, the Estate District and the Megamart retail park",
        "Four trucks, from the Bantam Dart to the Cistern Heavy",
        "Upgrades for bucket size, pour speed, refill speed and squeegee length",
        "Rebirths for permanent cash multipliers",
        "Daily rewards, quests and global leaderboards",
        "An AFK Yard that keeps paying while you're away"
      ],
      images: [
        { src: "assets/img/games/seal-a-driveway/1.webp", alt: "A player drags a squeegee across a glossy black driveway beside a Seal A Driveway sign" },
        { src: "assets/img/games/seal-a-driveway/2.webp", alt: "A player spreads fresh sealer while a sealer truck waits outside the house" },
        { src: "assets/img/games/seal-a-driveway/3.webp", alt: "Three players with squeegees on a half-sealed driveway under the game's logo" },
        { src: "assets/img/games/seal-a-driveway/4.webp", alt: "Before and after: a faded driveway turned glossy black" },
        { src: "assets/img/games/seal-a-driveway/5.webp", alt: "Before and after: cracked grey asphalt next to freshly sealed asphalt" },
        { src: "assets/img/games/seal-a-driveway/6.webp", alt: "A squeegee pushing sealer down a long driveway" }
      ]
    },
    {
      slug: "shovel-a-driveway",
      name: "Shovel A Driveway",
      universeId: 10772028115,
      placeId: 98047140834705,
      repo: null,
      genre: "Simulator",
      accent: "#8fdcff",
      tagline: "Clear the snow, sell it at the Snow Cruncher, and work your way up to a plow truck.",
      description:
        "Dig out driveways and whole roads, then sell every load at the Snow Cruncher. Put the money into a better shovel, more speed and more storage until you're driving the machines. Clear Your Street first, then take on Frostpine.",
      features: [
        "Plow trucks, a bulldozer, a monster truck, a Snow Blower and a Flamethrower to unlock",
        "Upgrades for your shovel, speed and storage",
        "Two places to clear: Your Street and Frostpine",
        "Snowmen to watch out for after dark",
        "Play solo or bring up to 4 friends"
      ],
      images: [
        { src: "assets/img/games/shovel-a-driveway/1.webp", alt: "Pushing a red shovel up a snowy driveway towards a log cabin at sunset" },
        { src: "assets/img/games/shovel-a-driveway/2.webp", alt: "An orange plow truck pushes through deep snow in a shop car park" },
        { src: "assets/img/games/shovel-a-driveway/3.webp", alt: "A gold present glows in the snow on a street of cabins" },
        { src: "assets/img/games/shovel-a-driveway/4.webp", alt: "A shovel piled high with snow on a dark driveway" }
      ]
    },
    {
      slug: "paint-a-house",
      name: "Paint a House",
      universeId: 10764404426,
      placeId: 118564698121472,
      repo: null,
      genre: "Co-op simulator",
      accent: "#6d8bff",
      tagline: "Pick a colour, load up the truck, and paint the whole house inside and out.",
      description:
        "Pull up to a bare house, load up at the truck and cover every wall inside and out. Mix any colour at the paint bench, then carry in sofas, beds and lamps once the walls are done. Team up in the lobby to take on the starter house or the full mansion together.",
      features: [
        "Two jobs: the starter house or the full mansion",
        "Any colour you can mix at the paint bench",
        "A co-op lobby: claim a bay, load the truck, ride out together",
        "Upgrades for roller size, tin size, carrying and speed",
        "Gems that carry over, and a Helper you can hire"
      ],
      images: [
        { src: "assets/img/games/paint-a-house/1.webp", alt: "A player rolls blue paint onto a white wall in an empty room" },
        { src: "assets/img/games/paint-a-house/2.webp", alt: "A startled painter next to a freshly painted blue wall" },
        { src: "assets/img/games/paint-a-house/3.webp", alt: "First-person view of a roller covering a wall in blue" },
        { src: "assets/img/games/paint-a-house/4.webp", alt: "Before and after: a bare room and the same room painted blue" },
        { src: "assets/img/games/paint-a-house/5.webp", alt: "Before and after: a cracked plaster wall and a smooth blue one" },
        { src: "assets/img/games/paint-a-house/6.webp", alt: "A roller finishing a wall in bright blue" }
      ]
    },
    {
      slug: "clean-the-beach",
      name: "Clean the Beach",
      universeId: 10738251346,
      placeId: 98491176124242,
      repo: "https://github.com/suadalam/clean-the-beach",
      genre: "Simulator",
      accent: "#2fd4c0",
      tagline: "Rake the shore, wash your finds, and fill the Index across four islands.",
      description:
        "Drag a rake through the sand until every can, bottle and buried lump is off the shore. The good finds come up crusted, so blast them clean at the Wash Bay, sell them and move on to the next island. Events land every ten minutes.",
      features: [
        "Four shores: Beach, Dunes, Sakura Cove and Ashfall Isle",
        "100+ finds across six rarities to collect in the Index",
        "Machines to buy, or a Sandbot that rakes for you",
        "Pets to hatch for luck, equip and trade",
        "Events every 10 minutes: Golden Hour, Scrap Rush and Golden Cans"
      ],
      images: [
        { src: "assets/img/games/clean-the-beach/1.webp", alt: "The Clean the Beach logo over a littered shoreline turning into clean sand" },
        { src: "assets/img/games/clean-the-beach/2.webp", alt: "A player pushes a beach rake through sand scattered with litter" },
        { src: "assets/img/games/clean-the-beach/3.webp", alt: "A tracked beach-cleaning machine scoops up rubbish along the shore" },
        { src: "assets/img/games/clean-the-beach/4.webp", alt: "Before and after: a player on a filthy beach and on a clean one" },
        { src: "assets/img/games/clean-the-beach/5.webp", alt: "Two players react to treasure dug up on the beach" },
        { src: "assets/img/games/clean-the-beach/6.webp", alt: "First-person view pushing a sand sifter across the beach" }
      ]
    },
    {
      slug: "arcteryx-beading-tycoon",
      name: "Arc'teryx Beading Tycoon",
      universeId: 10771419837,
      placeId: 135060501061525,
      repo: "https://github.com/suadalam/arcteryx-beading-tycoon",
      genre: "Tycoon",
      accent: "#ffa15c",
      tagline: "Start with a cardboard stall. End up running a jacket empire on the mountain.",
      description:
        "Sew jackets, sell them to a line of customers and grow a street stall into the biggest jacket business on the mountain. Build a Shower Test Lab, a Flagship Store and a Warehouse, then the Bank on the hill and your own Office Tower.",
      features: [
        "A Shower Test Lab to rain-test your jackets",
        "A Flagship Store, Warehouse, Bank and Financial District to build",
        "Staff and managers who keep the cash flowing",
        "Rebirths with the Investors for a permanent boost",
        "Gold from achievements to spend on lasting powers"
      ],
      images: [
        { src: "assets/img/games/arcteryx-beading-tycoon/1.webp", alt: "Day 1, Day 10 and Day 100: a street stall grows into a flagship jacket store" }
      ]
    },
    {
      slug: "anime-ragdoll-physics",
      name: "Anime Ragdoll Physics",
      universeId: 10775720562,
      placeId: 125248938595050,
      repo: "https://github.com/suadalam/anime-ragdoll-physics",
      genre: "Physics sandbox",
      accent: "#ff6b6b",
      tagline: "Launch dummies around a park full of wild attractions. Every hit is real ragdoll physics.",
      description:
        "A physics playground. Knock dummies around with your fists, a bat, a sword or a giant hammer and watch them tumble, flop and bounce. Ride the Mega Slide, get blown away by The Big Fan, and bend the rules with sliders for gravity, strength and fling power.",
      features: [
        "Fists, grab-and-throw, a bat, a sword, a giant hammer and a blaster that upgrades",
        "12 fighters with special powers and an ultimate move",
        "Mega Slide, The Big Fan, Bounce Park, the Boxing Ring and more",
        "Dummies, crates and barrels you can spawn anywhere",
        "Sliders for speed, jump, gravity, strength and fling power"
      ],
      images: [
        { src: "assets/img/games/anime-ragdoll-physics/1.webp", alt: "Training dummies tumble through the air under the words Satisfying Physics" },
        { src: "assets/img/games/anime-ragdoll-physics/2.webp", alt: "A ragdoll flies away from an explosion in the test park" },
        { src: "assets/img/games/anime-ragdoll-physics/3.webp", alt: "A dummy pinned with arrows beside the words Piercing Projectiles" },
        { src: "assets/img/games/anime-ragdoll-physics/4.webp", alt: "Dummies crash into the ground in a heap" },
        { src: "assets/img/games/anime-ragdoll-physics/5.webp", alt: "A dummy hit by arrows as an explosion goes off behind it" }
      ]
    },
    {
      slug: "slide-down-the-river",
      name: "Slide down the River",
      universeId: 10768682825,
      placeId: 85834364003184,
      repo: null,
      genre: "Arcade",
      accent: "#b6f03c",
      tagline: "Belly-flop down a giant slide, launch off the end, and fly right across the river.",
      description:
        "Slide down on your belly, tap in the green to launch, and try to clear the water. Each river you cross pays Wins to spend on faster wax and cooler boards, and a rebirth sends you further still.",
      features: [
        "90 rivers across three worlds: Kahuna Falls, Candy Cascades and Galaxy Rapids",
        "Logs, rafts and space junk to flip over",
        "Bosses to outrun: Big Kahuna, Gumball Grump and the Void Whale",
        "A Slide Gym where you train your Slide Power",
        "A leaderboard for the best sliders"
      ],
      images: [
        { src: "assets/img/games/slide-down-the-river/1.webp", alt: "Sliding down a blue water slide above a tropical island" },
        { src: "assets/img/games/slide-down-the-river/2.webp", alt: "Flipping over floating logs on a surfboard" },
        { src: "assets/img/games/slide-down-the-river/3.webp", alt: "Racing through a pink candy tunnel on a striped board" },
        { src: "assets/img/games/slide-down-the-river/4.webp", alt: "Three sliders race past planets and asteroids" },
        { src: "assets/img/games/slide-down-the-river/5.webp", alt: "Looking down a tall slide at a river through the forest" },
        { src: "assets/img/games/slide-down-the-river/6.webp", alt: "Rushing down a pink river between banks of cake" }
      ]
    },
    {
      slug: "train-or-die",
      name: "Train or Die",
      universeId: 10583812701,
      placeId: 100236430418440,
      repo: "https://github.com/suadalam/train-or-die",
      genre: "Survival",
      accent: "#7cd767",
      tagline: "500 miles of open line to Union Terminus. One train, one crew, and nobody coming to help.",
      description:
        "Drive a full cab across 500 miles of track while everything goes wrong: engine fires, blackouts, burst pipes, moose on the line, bandit raids and blizzards. Keep six passengers fed from the galley, refuel on the roof at line speed, and stay ahead of what's closing in from behind.",
      features: [
        "A full cab: throttle, brake, points lever, horn and wipers",
        "Junctions to read and set, or you ride into the buffers",
        "Fires, blackouts, burst pipes and windows blown in by the gale",
        "A galley to cook in and six passengers to keep fed",
        "Supply drops to the roof by helicopter"
      ],
      images: [
        { src: "assets/img/games/train-or-die/1.webp", alt: "The view from the driver's cab as a moose stands on the line ahead of a burning train" },
        { src: "assets/img/games/train-or-die/2.webp", alt: "A conductor clings to the side of a train crossing a bridge at night" },
        { src: "assets/img/games/train-or-die/3.webp", alt: "A crew member stands on a train racing past a burning chasm" },
        { src: "assets/img/games/train-or-die/4.webp", alt: "A player aims a water cannon at a passenger train on a bridge" }
      ]
    },
    {
      slug: "roll-a-snowball",
      name: "+1 Roll A Snowball",
      universeId: 10768236389,
      placeId: 114085529645812,
      repo: null,
      genre: "Simulator",
      accent: "#dfeaff",
      tagline: "Roll a snowball until it's huge, then use it to build a bridge to the next island.",
      description:
        "Push your snowball across the snow field and it grows with every step. Once it's big enough, head off the edge and lay a snow bridge over the ocean. Reach the gold pad to claim your Wins, but if the snow runs out on the way, you're in the water.",
      features: [
        "Upgrades, new snow types and pets to spend your Wins on",
        "Rebirths that open new worlds, from Pine Woods to Crystal Caves and Aurora Peaks",
        "Live events: Blizzard Bonanza, Avalanche Dash and Golden Frost",
        "Golden snow that's worth extra",
        "Snow while you're offline and a reward every day"
      ],
      images: [
        { src: "assets/img/games/roll-a-snowball/1.webp", alt: "A player rolls a snowball along an ice bridge to an island with a gold trophy" },
        { src: "assets/img/games/roll-a-snowball/2.webp", alt: "A snowball grows as a player pushes it over a field of snow" },
        { src: "assets/img/games/roll-a-snowball/3.webp", alt: "A snow bridge reaches across deep blue water" },
        { src: "assets/img/games/roll-a-snowball/4.webp", alt: "A giant snowball rolls down a long snowy hill" },
        { src: "assets/img/games/roll-a-snowball/5.webp", alt: "A player in sunglasses leans on a snowball bigger than they are" },
        { src: "assets/img/games/roll-a-snowball/6.webp", alt: "A player runs from a huge snowball beside a snowman and cabins" }
      ]
    },
    {
      slug: "plane-duels",
      name: "Plane Duels",
      universeId: 10774050623,
      placeId: 75896323389714,
      repo: null,
      genre: "Shooter",
      accent: "#b18cff",
      tagline: "Shoot down the King, take the crown, and hold on to it for as long as you can.",
      description:
        "A fast, top-down dogfight where the whole server hunts one pilot. The top scorer is the King, with a crown, extra health and a bounty on their head. Shoot them down and all of it is yours, until everyone turns on you.",
      features: [
        "Crates to grab before they sink: Scatter Cannon, Railgun, lock-on Rockets, Power Fist and Bombs",
        "Whoever shot you down is marked, so you can get them back",
        "A storm waiting outside the red border",
        "Ranks from Cadet to Sky Legend and a weekly leaderboard",
        "New planes and colours to unlock"
      ],
      images: [
        { src: "assets/img/games/plane-duels/1.webp", alt: "The Plane Duels logo over two jets firing at each other above the sea" },
        { src: "assets/img/games/plane-duels/2.webp", alt: "A jet flies into a dogfight with three others over islands" },
        { src: "assets/img/games/plane-duels/3.webp", alt: "A jet fires at a target above an aircraft carrier" },
        { src: "assets/img/games/plane-duels/4.webp", alt: "A plain jet at an airfield beside an upgraded one" },
        { src: "assets/img/games/plane-duels/5.webp", alt: "A starter jet in a hangar beside one with blue engines" },
        { src: "assets/img/games/plane-duels/6.webp", alt: "A basic jet beside the top jet" }
      ]
    },
    {
      slug: "tiny-fishing",
      name: "Tiny Fishing",
      universeId: 10500548446,
      placeId: 83205688837463,
      repo: "https://github.com/suadalam/tiny-fishing",
      genre: "Fishing",
      accent: "#39b5ff",
      tagline: "Cast deep, steer the hook through the shoal, and haul in everything it touches.",
      description:
        "Cast your line, steer the hook through the shoal on the way back up and haul in everything it touches. Dive through six zones from Lighthouse Cove to the Molten Abyss, roll for rare bait and chase 61 fish from Common to Mythic.",
      features: [
        "Six zones, from Lighthouse Cove down to the Molten Abyss",
        "61 fish across six rarities, Common to Mythic",
        "12 baits to roll for, the rarest a 1 in 435 million pull",
        "10 rods and 8 boats to unlock",
        "Auto Fishing, potions and Jackpot Casts"
      ],
      images: [
        { src: "assets/img/games/tiny-fishing/1.webp", alt: "The Tiny Fishing logo over a rowboat on clear water with a whale's shadow below" },
        { src: "assets/img/games/tiny-fishing/2.webp", alt: "A player in a rowboat hooks a giant whale" },
        { src: "assets/img/games/tiny-fishing/3.webp", alt: "A player on a pier reels in a sea monster" },
        { src: "assets/img/games/tiny-fishing/4.webp", alt: "A golden shark hauled out of the sea" },
        { src: "assets/img/games/tiny-fishing/5.webp", alt: "A big catch lifted beside a fishing boat" },
        { src: "assets/img/games/tiny-fishing/6.webp", alt: "A mystery fish silhouette below a fishing boat" }
      ]
    },
    {
      slug: "anime-duels",
      name: "Anime Duels",
      universeId: 10774700611,
      placeId: 132769326204535,
      repo: "https://github.com/suadalam/anime-duels",
      genre: "Fighting",
      accent: "#e45cff",
      tagline: "Pick a team of three fighters and send rivals flying across a neon city.",
      description:
        "Anime ragdoll battles in a neon city. Pick three fighters, swap between them mid-fight, and land combos and ultimates with real knockback. Every KO adds 100 HP, and lower health means slower moves and shorter dashes.",
      features: [
        "10 anime-inspired fighters, each with an ultimate",
        "Teams of three you can swap between mid-fight",
        "Ragdoll knockback, combos and giant forms",
        "Daily rewards, with a free fighter on day 7",
        "A shop for emotes, KO effects, skins, auras and titles"
      ],
      images: [
        { src: "assets/img/games/anime-duels/1.webp", alt: "A fighter faces a glowing red temple at night" },
        { src: "assets/img/games/anime-duels/2.webp", alt: "A white-haired fighter surrounded by purple lightning" },
        { src: "assets/img/games/anime-duels/3.webp", alt: "A fighter charging up in a storm of electricity" }
      ]
    }
  ]
};
