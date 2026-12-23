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
      slug: "design-a-drink",
      name: "Design a Drink",
      universeId: 10775475434,
      placeId: 70997673982331,
      repo: null,
      genre: "Cafe tycoon",
      accent: "#ff93b8",
      tagline: "Pull the espresso, steam the milk, and draw latte art on every cup.",
      description:
        "Run a cozy cafe of your own. Pour the coffee, pump the syrup, draw a design in the foam and finish it with cream, toppings and sauce. Serve regulars, birthday kids and a picky food critic until your tiny shop has a terrace, a second floor and a rooftop patio.",
      features: [
        "25 latte art designs to draw",
        "Rare guests: a Pop Star, a Royal, the Golden Guest",
        "Baristas who keep earning while you're away",
        "Skateboards, scooters and bikes for deliveries",
        "Friends who turn up as customers and staff",
        "A gift for coming back every day"
      ],
      images: [
        { src: "assets/img/games/design-a-drink/1.webp", alt: "A box of twelve drinks, each with its own latte art or topping, beside the Design a Drink logo" },
        { src: "assets/img/games/design-a-drink/2.webp", alt: "Pour, draw, serve: espresso runs into a cup, milk draws a heart, and a barista hands it over" },
        { src: "assets/img/games/design-a-drink/3.webp", alt: "Milk poured from a steel jug makes a heart in a cup of coffee" },
        { src: "assets/img/games/design-a-drink/4.webp", alt: "The same heart poured into a green matcha latte" },
        { src: "assets/img/games/design-a-drink/5.webp", alt: "A smiling frog drawn in the foam of a latte" }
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
    }
  ]
};
