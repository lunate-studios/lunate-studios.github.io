/*
  Lunate Studios: the game list.

  This is the file to edit when a game changes or a new one ships.
  - Each game needs a universeId and placeId from Roblox (the placeId is the
    number in the game's roblox.com/games/<placeId> link).
  - Images live in assets/img/games/<slug>/. "images" fill the popup, "tile" is
    the square picture in the picker, and "stage" is the big picture beside the
    game's name. Leave "stage" out and the first image is used.
  - "accent" is the colour the stage turns. Pick a light, strong colour: the
    text on it is near-black.
  - Play counts and favorites are NOT typed here. They come from stats.js,
    which `node tools/update-stats.mjs` refreshes from Roblox.
*/
window.LUNATE = {
  groupId: 261071327,
  communityUrl: "https://www.roblox.com/communities/261071327/Lunate-Studios",
  githubUrl: "https://github.com/suadalam",

  // The game the picker shows first.
  flagship: "seal-a-driveway",

  // Games that get a "Beta" badge.
  beta: ["train-or-die"],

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
      techNote:
        "The sealer is simulated, not painted on. A client-side fluid solver spreads it, coats the asphalt and cures it, so every stroke and every missed patch shows.",
      signoff: "Sealed is sealed.",
      stage: { src: "assets/img/games/seal-a-driveway/1.webp", position: "50% 40%" },
      tile: { src: "assets/img/games/seal-a-driveway/icon.webp" },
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
      signoff: "How much can you paint?",
      stage: { src: "assets/img/games/paint-a-house/3.webp", position: "50% 40%" },
      tile: { src: "assets/img/games/paint-a-house/icon.webp" },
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
      signoff: "Clean is clean.",
      stage: { src: "assets/img/games/clean-the-beach/2.webp", position: "50% 30%" },
      tile: { src: "assets/img/games/clean-the-beach/icon.webp" },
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
      signoff: "Can you go from a cardboard box to the top floor?",
      stage: { src: "assets/img/games/arcteryx-beading-tycoon/1.webp", small: true },
      tile: { src: "assets/img/games/arcteryx-beading-tycoon/icon.webp" },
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
      stage: { src: "assets/img/games/anime-ragdoll-physics/4.webp", position: "50% 40%" },
      tile: { src: "assets/img/games/anime-ragdoll-physics/tile.webp" },
      images: [
        { src: "assets/img/games/anime-ragdoll-physics/1.webp", alt: "Training dummies tumble through the air under the words Satisfying Physics" },
        { src: "assets/img/games/anime-ragdoll-physics/2.webp", alt: "A ragdoll flies away from an explosion in the test park" },
        { src: "assets/img/games/anime-ragdoll-physics/3.webp", alt: "A dummy pinned with arrows beside the words Piercing Projectiles" },
        { src: "assets/img/games/anime-ragdoll-physics/4.webp", alt: "Dummies crash into the ground in a heap" },
        { src: "assets/img/games/anime-ragdoll-physics/5.webp", alt: "A dummy hit by arrows as an explosion goes off behind it" }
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
      stage: { src: "assets/img/games/train-or-die/1.webp", position: "50% 40%" },
      tile: { src: "assets/img/games/train-or-die/icon.webp" },
      images: [
        { src: "assets/img/games/train-or-die/1.webp", alt: "The view from the driver's cab as a moose stands on the line ahead of a burning train" },
        { src: "assets/img/games/train-or-die/2.webp", alt: "A conductor clings to the side of a train crossing a bridge at night" },
        { src: "assets/img/games/train-or-die/3.webp", alt: "A crew member stands on a train racing past a burning chasm" },
        { src: "assets/img/games/train-or-die/4.webp", alt: "A player aims a water cannon at a passenger train on a bridge" }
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
      signoff: "Caught is caught.",
      stage: { src: "assets/img/games/tiny-fishing/2.webp", position: "50% 50%" },
      tile: { src: "assets/img/games/tiny-fishing/icon.webp" },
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
      stage: { src: "assets/img/games/anime-duels/1.webp", position: "50% 50%" },
      tile: { src: "assets/img/games/anime-duels/tile.webp" },
      images: [
        { src: "assets/img/games/anime-duels/1.webp", alt: "A fighter faces a glowing red temple at night" },
        { src: "assets/img/games/anime-duels/2.webp", alt: "A white-haired fighter surrounded by purple lightning" },
        { src: "assets/img/games/anime-duels/3.webp", alt: "A fighter charging up in a storm of electricity" }
      ]
    }
  ]
};
