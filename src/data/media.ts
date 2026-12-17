// The photo entries below were generated from the files in public/media/photos
// (sources in scripts/media/sources.json). Add your own entries by hand in the same shape.

/**
 * The nature photos and short video clips in public/media/.
 *
 * Every file here is public domain or CC0 (or, later, the owner's own), and
 * each entry records where it came from. They are scenery: nothing in them is
 * PokeCap's stock, staff, premises or events, so never caption them as such.
 */

export interface MediaCredit {
  /** The work's title where it was published. */
  title: string;
  /** The photographer or agency. */
  author: string;
  /** The page it came from. Always https. */
  sourceUrl: string;
  licence: "Public domain" | "CC0";
}

export interface Photo {
  id: string;
  /** Path under public/. 3840 pixels wide (4K). */
  src: string;
  width: number;
  height: number;
  /** One plain sentence saying what is in the picture. */
  alt: string;
  /** A 16-pixel-wide copy as a data URI, for a blurred placeholder. */
  blurDataURL: string;
  credit: MediaCredit;
  tags: readonly string[];
  /** average colour as a token-free rgb() string, for a placeholder */
  colour: string;
}

export interface VideoClip {
  id: string;
  /** The clip's first frame as a still, 3840 pixels wide. Path under public/. */
  poster: string;
  /** Size of the largest version (sources.uhd). */
  width: number;
  height: number;
  /** Length of the clip. The clips have no sound track. */
  seconds: number;
  /** hd is 1920x1080 MP4, uhd is 3840x2160 MP4, webm is 1920x1080 VP9. */
  sources: { hd: string; uhd: string; webm?: string };
  /** One plain sentence saying what the clip shows. */
  alt: string;
  credit: MediaCredit;
  tags: readonly string[];
}

export const photos: readonly Photo[] = [
  {
    id: "tropical-beach-waves",
    src: "/media/photos/tropical-beach-waves.webp",
    width: 3840,
    height: 2560,
    alt: "Waves roll onto a sandy beach, seen from above past a palm frond.",
    blurDataURL:
      "data:image/webp;base64,UklGRmgAAABXRUJQVlA4IFwAAAAQAgCdASoQAAsAA4BaJaACdAEfBLMaIOUgAP7kCr56KSg4AL1ANI+1blqYVFsBrtDWIEQWqHJH9DCErKdXw+5gzkQazyYU7Q0cIEQs/LpV5Vo9RHcvs3++Z0yAAA==",
    credit: {
      title: "Tropical-beach",
      author: "Brodie Vissers",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Tropical-beach.jpg",
      licence: "CC0",
    },
    tags: ["ocean", "beach", "island"],
    colour: "rgb(200 216 216)",
  },
  {
    id: "palm-coast",
    src: "/media/photos/palm-coast.webp",
    width: 3840,
    height: 2560,
    alt: "A palm-lined coast curves along a calm blue sea under a clear sky.",
    blurDataURL:
      "data:image/webp;base64,UklGRlIAAABXRUJQVlA4IEYAAAAQAgCdASoQAAsAA4BaJagCdAEWT87CebnwAPzd4AsjZQtovgiyTtXfy15WXD9vye7W/1JqJzS0ccF5Xm5NOityZx5WxmAA",
    credit: {
      title: "Punta-Tuna-Beach-High-Shot",
      author: "BrickLightning",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Punta-Tuna-Beach-High-Shot.jpg",
      licence: "CC0",
    },
    tags: ["ocean", "beach", "island", "tall-ok"],
    colour: "rgb(8 8 8)",
  },
  {
    id: "beach-through-trees",
    src: "/media/photos/beach-through-trees.webp",
    width: 3840,
    height: 2560,
    alt: "A quiet sandy cove seen from the shade of overhanging trees.",
    blurDataURL:
      "data:image/webp;base64,UklGRmwAAABXRUJQVlA4IGAAAAAwAgCdASoQAAsAA4BaJQBdgMXS4IekAbC0MAD+81NyhJxHXpygEEF5zMejaOYY2I4WlglhIxVYptTn7HoMq0lExXhRXL++vlu/1x9W0m+cOryR2IT8I2eeGFsFfCMB8AA=",
    credit: {
      title: "Brush and Beach (33291885250)",
      author: "Neil Dalphin",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Brush_and_Beach_(33291885250).jpg",
      licence: "CC0",
    },
    tags: ["beach", "ocean", "island"],
    colour: "rgb(8 8 8)",
  },
  {
    id: "forest-waterfall",
    src: "/media/photos/forest-waterfall.webp",
    width: 3840,
    height: 2560,
    alt: "A small waterfall drops into a pool among mossy branches and bright green leaves.",
    blurDataURL:
      "data:image/webp;base64,UklGRm4AAABXRUJQVlA4IGIAAADQAQCdASoQAAsAA4BaJbAAAgOxCmbn4AD+cweRjcJgxU/nzXPgS8Kes2XmM4BkZvPquA5rWFEffhZMa07g+EqOLGQVGZwVEJn+GKwH3FX7ysVXOuBtSc6H/YLlf/BiBCwAAA==",
    credit: {
      title: "Butte Creek Waterfall, Oregon (31900065663)",
      author: "Bonnie from United States",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Butte_Creek_Waterfall%2C_Oregon_(31900065663).jpg",
      licence: "CC0",
    },
    tags: ["waterfall", "forest", "tall-ok"],
    colour: "rgb(24 24 24)",
  },
  {
    id: "fern-stream",
    src: "/media/photos/fern-stream.webp",
    width: 3840,
    height: 2560,
    alt: "A stream runs over rocks between tree ferns, with a waterfall in the distance.",
    blurDataURL:
      "data:image/webp;base64,UklGRlgAAABXRUJQVlA4IEwAAADwAQCdASoQAAsAA4BaJZgC7AC9Lb52D7AA/ubMidgTQ90JnE/XChhHMpExdnKSg3NIob9gB1nmQvNeWrg166jPxX663/UpOvamAAAA",
    credit: {
      title: "Blue stream with a waterfall (Unsplash)",
      author: "Steve Bittinger sbittinger",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Blue_stream_with_a_waterfall_(Unsplash).jpg",
      licence: "CC0",
    },
    tags: ["waterfall", "forest"],
    colour: "rgb(8 8 8)",
  },
  {
    id: "tall-waterfall",
    src: "/media/photos/tall-waterfall.webp",
    width: 3840,
    height: 2563,
    alt: "A tall waterfall pours down a cliff into a pool beside a bright green slope.",
    blurDataURL:
      "data:image/webp;base64,UklGRnIAAABXRUJQVlA4IGYAAAAwAgCdASoQAAsAA4BaJZgCdAECwOG1XcGAQAD8NrETSjmmOzjxCsuIEZTd8lAy8Lzo9TcVXXZO5QakxLno+2O9TSJSDvq2wT7NoJN9Dbii09jWAyJapH6/UwzLqu/2b/oRrdtIAAA=",
    credit: {
      title: "Charming forest waterfall (Unsplash)",
      author: "Nathan Anderson nathananderson",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Charming_forest_waterfall_(Unsplash).jpg",
      licence: "CC0",
    },
    tags: ["waterfall", "forest", "mountain"],
    colour: "rgb(8 8 8)",
  },
  {
    "id": "quebec-autumn-hillside",
    "src": "/media/photos/quebec-autumn-hillside.webp",
    "width": 3840,
    "height": 1901,
    "alt": "A hillside of red, orange and yellow autumn trees above a grassy track near Quebec City.",
    "blurDataURL": "data:image/webp;base64,UklGRlIAAABXRUJQVlA4IEYAAAAQAgCdASoQAAgAA4BaJbACdEf/geftAVJAAP6yPRo9hvQWGWSoS68sf/vA5Tk42Q3bxRP8Au1auB6Binq0iKVySciGAAAA",
    "credit": {
      "title": "Autumn forest near Avenue du Bourg-Royal, Quebec City",
      "author": "Wilfredo Rodríguez (Wilfredor)",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Autumn_forest_near_Avenue_du_Bourg-Royal%2C_Quebec_City.jpg",
      "licence": "CC0"
    },
    "tags": [
      "forest",
      "mountain",
      "autumn"
    ],
    "colour": "rgb(161 127 80)"
  },
  {
    "id": "autumn-canopy-gold",
    "src": "/media/photos/autumn-canopy-gold.webp",
    "width": 3840,
    "height": 2563,
    "alt": "Golden autumn leaves seen from below, with blue sky between tall straight trunks.",
    "blurDataURL": "data:image/webp;base64,UklGRlIAAABXRUJQVlA4IEYAAADwAQCdASoQAAsAA4BaJbACdADHT5qVrvAA/tDBts08IoYis9aGKpMufp9nEsEc9UnamdtWC/o4Z5QN0wgAaFJaIDUkAAAA",
    "credit": {
      "title": "Autumn forest canopy (Unsplash)",
      "author": "Andrew Preble",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Autumn_forest_canopy_(Unsplash).jpg",
      "licence": "CC0"
    },
    "tags": [
      "forest",
      "sky",
      "autumn",
      "tall-ok"
    ],
    "colour": "rgb(131 98 63)"
  },
  {
    "id": "sunlit-cedar-forest",
    "src": "/media/photos/sunlit-cedar-forest.webp",
    "width": 3840,
    "height": 2880,
    "alt": "Morning sunlight filters through tall cedars and ferns in an Ontario autumn forest.",
    "blurDataURL": "data:image/webp;base64,UklGRlQAAABXRUJQVlA4IEgAAADwAQCdASoQAAwAA4BaJaQAAjyGq6DUqgAA/t1n21fpylzrXyuTN0KG6arL6ws5VD+eyjvFbcCp78VcoOy+2E+khAKUMTAAAAA=",
    "credit": {
      "title": "Sunlight filters through autumn forest at mara provincial park",
      "author": "Extemporalist",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Sunlight_filters_through_autumn_forest_at_mara_provincial_park.JPG",
      "licence": "CC0"
    },
    "tags": [
      "forest",
      "autumn"
    ],
    "colour": "rgb(100 96 100)"
  },
  {
    "id": "lake-matheson-dawn",
    "src": "/media/photos/lake-matheson-dawn.webp",
    "width": 3840,
    "height": 2560,
    "alt": "Snowy mountains and dark forest reflected in a still lake under a violet dawn sky.",
    "blurDataURL": "data:image/webp;base64,UklGRmAAAABXRUJQVlA4IFQAAADQAQCdASoQAAsAA4BaJYgAAqH2RIELAAD+3iF0pvySozGJ67BLfDMnaChWj1JM67GMELmiNreDnslAo5K7HHPBFx8bwR/GXWpajDv9kC+qXZ8oAAA=",
    "credit": {
      "title": "Morning Fog at Lake Matheson (Unsplash)",
      "author": "Jingwei Ke",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Morning_Fog_at_Lake_Matheson_(Unsplash).jpg",
      "licence": "CC0"
    },
    "tags": [
      "lake",
      "mountain",
      "sunrise",
      "mist"
    ],
    "colour": "rgb(96 86 114)"
  },
  {
    "id": "fog-over-lake",
    "src": "/media/photos/fog-over-lake.webp",
    "width": 3840,
    "height": 1992,
    "alt": "Low fog drifts over a calm lake while the sun breaks through pale clouds.",
    "blurDataURL": "data:image/webp;base64,UklGRkgAAABXRUJQVlA4IDwAAADwAQCdASoQAAgAA4BaJZwCw7EUgCDaawAA/gQJm32+xWVWJStf2rYfTXFn206jw2A1Cr7867VtGB0JAAA=",
    "credit": {
      "title": "Fog over lake in Oslo (Norway) (Unsplash)",
      "author": "Atle Mo",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Fog_over_lake_in_Oslo_(Norway)_(Unsplash).jpg",
      "licence": "CC0"
    },
    "tags": [
      "lake",
      "sky",
      "sunrise",
      "mist"
    ],
    "colour": "rgb(131 134 138)"
  },
  {
    "id": "rocky-lagoon",
    "src": "/media/photos/rocky-lagoon.webp",
    "width": 3840,
    "height": 2560,
    "alt": "Smooth pink rocks and still tide pools beside a calm, hazy sea.",
    "blurDataURL": "data:image/webp;base64,UklGRmIAAABXRUJQVlA4IFYAAADQAQCdASoQAAsAA4BaJQBOgCIF3KAkgAD+8j4p0uOvtlQJ7xn319ZxSr0cKHQLdiMXEsULzVAnf+avjRZbZKTFp8Ox0xM0bzSNVmq+2IoWYDgeFOBIAA==",
    "credit": {
      "title": "Rocky ocean lagoon (Unsplash)",
      "author": "Magnus Lindvall",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Rocky_ocean_lagoon_(Unsplash).jpg",
      "licence": "CC0"
    },
    "tags": [
      "ocean",
      "island"
    ],
    "colour": "rgb(129 130 133)"
  },
  {
    "id": "ottawa-river-shore",
    "src": "/media/photos/ottawa-river-shore.webp",
    "width": 3840,
    "height": 2164,
    "alt": "The wide Ottawa River ripples beside a sandy shore, with autumn trees along the far bank.",
    "blurDataURL": "data:image/webp;base64,UklGRkIAAABXRUJQVlA4IDYAAACwAQCdASoQAAkAA4BaJQBOgCHXZ5cYAP7F+58BAZB9bKYvNFzcBJBpA9wXwv9kuGyLN502AAA=",
    "credit": {
      "title": "Ottawa River view from Petrie Island, Orleans, ON",
      "author": "Ontariocarguy07",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Ottawa_River_view_from_Petrie_Island%2C_Orleans%2C_ON.jpg",
      "licence": "CC0"
    },
    "tags": [
      "lake",
      "river",
      "sky",
      "autumn"
    ],
    "colour": "rgb(124 144 158)"
  },
  {
    "id": "gatineau-autumn-trail",
    "src": "/media/photos/gatineau-autumn-trail.webp",
    "width": 3840,
    "height": 2560,
    "alt": "A gravel trail runs through golden autumn woods in Gatineau Park, with two walkers far along it.",
    "blurDataURL": "data:image/webp;base64,UklGRlIAAABXRUJQVlA4IEYAAAAQAgCdASoQAAsAA4BaJbACdAD8DJ8NcjsAAP5yERvgSSFjfiNlRzIDibnNBRidXy8m92XNCZ7D9lDmaZWQcjsPjXl0AAAA",
    "credit": {
      "title": "Hiking Trail in Gatineau Park in 2022",
      "author": "Dwong33",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Hiking_Trail_in_Gatineau_Park_in_2022.jpg",
      "licence": "CC0"
    },
    "tags": [
      "forest",
      "autumn"
    ],
    "colour": "rgb(148 103 61)"
  },
  {
    "id": "inle-lake-sunrise",
    "src": "/media/photos/inle-lake-sunrise.webp",
    "width": 3840,
    "height": 2560,
    "alt": "The sun rises over a misty lake behind two stilt houses.",
    "blurDataURL": "data:image/webp;base64,UklGRlgAAABXRUJQVlA4IEwAAAAQAgCdASoQAAsAA4BaJbACdAEPEKN0aQYAAPzTxX746Po6cVy+1YIP9jj5ThedxXjRgDW7OV1/jhJXybAndsa4zOB8RRsuWdEJoQAA",
    "credit": {
      "title": "Sunrise at Inle Lake",
      "author": "mydaydream89",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Sunrise_at_Inle_Lake.JPG",
      "licence": "CC0"
    },
    "tags": [
      "lake",
      "sunrise",
      "sky"
    ],
    "colour": "rgb(144 119 90)"
  },
  {
    "id": "lake-ontario-blue-dawn",
    "src": "/media/photos/lake-ontario-blue-dawn.webp",
    "width": 3840,
    "height": 2564,
    "alt": "A clear blue and orange dawn glows over Lake Ontario beside a rocky shore and autumn trees.",
    "blurDataURL": "data:image/webp;base64,UklGRlYAAABXRUJQVlA4IEoAAADwAQCdASoQAAsAA4BaJZACdAEOxMHLUAAA+yFzeRilYarWuYpKk3DDXVEVWNfeF1rkRtoGkHduf8J5Tje+hHSuCA8zErZAWiAAAA==",
    "credit": {
      "title": "Lake Ontario Sunrise (43412010530)",
      "author": "Joe deSousa",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Lake_Ontario_Sunrise_(43412010530).jpg",
      "licence": "CC0"
    },
    "tags": [
      "lake",
      "sunrise",
      "sky"
    ],
    "colour": "rgb(85 92 101)"
  },
  {
    "id": "orange-sunrise-reflection",
    "src": "/media/photos/orange-sunrise-reflection.webp",
    "width": 3840,
    "height": 2560,
    "alt": "An orange and violet sunrise sky mirrored in a still lake.",
    "blurDataURL": "data:image/webp;base64,UklGRmAAAABXRUJQVlA4IFQAAAAwAgCdASoQAAsAA4BaJbACdEf/gZYdJ55RAAD+3OIPYckphDXnat7HuU0LC7dgoTv4T0tSFX8fw5mx/i/Juiv616xjGIzDzcDcsShqvmqnyfiAAAA=",
    "credit": {
      "title": "Sunrise on Yellowstone Lake (Flat Mountain Arm) (32985162453)",
      "author": "Yellowstone National Park",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Sunrise_on_Yellowstone_Lake_(Flat_Mountain_Arm)_(32985162453).jpg",
      "licence": "Public domain"
    },
    "tags": [
      "lake",
      "sunrise",
      "sky"
    ],
    "colour": "rgb(150 104 81)"
  },
  {
    "id": "oldman-lake-morning",
    "src": "/media/photos/oldman-lake-morning.webp",
    "width": 3840,
    "height": 2560,
    "alt": "Red cliffs and pines reflected in a quiet mountain lake at first light.",
    "blurDataURL": "data:image/webp;base64,UklGRmAAAABXRUJQVlA4IFQAAAAwAgCdASoQAAsAA4BaJZQC7AEWUtygEhS9AADgNEMqcH21Kj/bmNqxglgMljJoh1q9ocBNwOGFgiR8XOeUwnchghcu6PFuT71wc0ljVgJWRmaIAAA=",
    "credit": {
      "title": "Sunrise at Oldman Lake (29401930406)",
      "author": "GlacierNPS",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Sunrise_at_Oldman_Lake_(29401930406).jpg",
      "licence": "Public domain"
    },
    "tags": [
      "lake",
      "mountain",
      "forest"
    ],
    "colour": "rgb(103 100 91)"
  },
  {
    "id": "sun-over-the-ocean",
    "src": "/media/photos/sun-over-the-ocean.webp",
    "width": 3840,
    "height": 2880,
    "alt": "The sun, low over distant hills, throws a bright path across calm water.",
    "blurDataURL": "data:image/webp;base64,UklGRk4AAABXRUJQVlA4IEIAAADQAQCdASoQAAwAA4BaJZgCdADcD6WTAAD+wGLBLLku7i2Q+6hhu177cTJ/wIDelqkhLDprWrK9NKA4oG1oedAAAAA=",
    "credit": {
      "title": "Sunrise Over the Ocean",
      "author": "Hommie09",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Sunrise_Over_the_Ocean.jpg",
      "licence": "CC0"
    },
    "tags": [
      "ocean",
      "sunrise",
      "sky"
    ],
    "colour": "rgb(98 99 90)"
  },
  {
    "id": "sunrise-on-the-waves",
    "src": "/media/photos/sunrise-on-the-waves.webp",
    "width": 3840,
    "height": 2560,
    "alt": "The low sun glints across ocean swells in warm pink light.",
    "blurDataURL": "data:image/webp;base64,UklGRmAAAABXRUJQVlA4IFQAAAAQAgCdASoQAAsAA4BaJZACdAD2Bj+0U6wAAPjhHzzXomrRSVVpu6vy/79Wb9oPFmQVIzq2sa8K2igvTrUPgl5cjmItQubtdelr5C9m3KLsBL6AAAA=",
    "credit": {
      "title": "Sunrise reflecting over ocean (Unsplash)",
      "author": "Daniel Delle Donne",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Sunrise_reflecting_over_ocean_(Unsplash).jpg",
      "licence": "CC0"
    },
    "tags": [
      "ocean",
      "sunrise"
    ],
    "colour": "rgb(114 87 85)"
  },
  {
    "id": "bright-blue-waves",
    "src": "/media/photos/bright-blue-waves.webp",
    "width": 3840,
    "height": 2550,
    "alt": "Blue waves roll in front of a hazy, pale sunrise and distant rocks.",
    "blurDataURL": "data:image/webp;base64,UklGRlwAAABXRUJQVlA4IFAAAABQAgCdASoQAAsAA4BaJQBOj+DE/wPQng5p9OAA/vcWkLYebI15oU/3ZCxOv4eZYyhIvc/Dtpnv0ynNJ1xjov2/+kQ/8E0uxBBjd0p0cwAAAA==",
    "credit": {
      "title": "Sunrise in Greece (Unsplash)",
      "author": "Anastasia Taioglou",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Sunrise_in_Greece_(Unsplash).jpg",
      "licence": "CC0"
    },
    "tags": [
      "ocean",
      "sunrise"
    ],
    "colour": "rgb(179 186 187)"
  },
  {
    "id": "tropical-bay-leaves",
    "src": "/media/photos/tropical-bay-leaves.webp",
    "width": 3840,
    "height": 2891,
    "alt": "A calm turquoise bay seen through tropical leaves under a blue sky with white clouds.",
    "blurDataURL": "data:image/webp;base64,UklGRmgAAABXRUJQVlA4IFwAAABQAgCdASoQAAwAA4BaJaACdAED/aH+wYXVaQAA/PsQQAuhIdp1XFI197x3J9azxkFsywKdClF5hU/ypVwZDJoUtayCh3fVQn8k9nTpYNeF4KYRc7p+mBy2kDxgAA==",
    "credit": {
      "title": "Tommy Beach, on Ishigakijima",
      "author": "Syced",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Tommy_Beach%2C_on_Ishigakijima.jpg",
      "licence": "CC0"
    },
    "tags": [
      "ocean",
      "island",
      "beach"
    ],
    "colour": "rgb(94 123 136)"
  },
  {
    "id": "coral-shore-bay",
    "src": "/media/photos/coral-shore-bay.webp",
    "width": 3840,
    "height": 2891,
    "alt": "A rocky coral shore and pale sand on a bright tropical bay, with green hills behind.",
    "blurDataURL": "data:image/webp;base64,UklGRl4AAABXRUJQVlA4IFIAAAAQAgCdASoQAAwAA4BaJYwCdAEO5guePzvgAP6yCT42gyORndzCozgI80QopP/zZG9fKev+Tp7eCVsiIvfAob74EQybHfEhlB+so2YDmmidAAAA",
    "credit": {
      "title": "Tommy Beach, on Ishigakijima 5",
      "author": "Syced",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Tommy_Beach%2C_on_Ishigakijima_5.jpg",
      "licence": "CC0"
    },
    "tags": [
      "ocean",
      "island",
      "beach",
      "mountain"
    ],
    "colour": "rgb(147 154 159)"
  },
  {
    "id": "crystal-beach-clouds",
    "src": "/media/photos/crystal-beach-clouds.webp",
    "width": 3840,
    "height": 2891,
    "alt": "A sandy beach curves toward the sea under rippled white clouds, with green coastal trees.",
    "blurDataURL": "data:image/webp;base64,UklGRlIAAABXRUJQVlA4IEYAAAAwAgCdASoQAAwAA4BaJYgCdAEPWck7e6P2oAD+3rPa5OK9O5E7SAd/8qvrBURJr7vexV2iC2wrpnovfAUB2YY9nL2iAAAA",
    "credit": {
      "title": "Crystal Beach 3",
      "author": "Syced",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Crystal_Beach_3.jpg",
      "licence": "CC0"
    },
    "tags": [
      "beach",
      "ocean",
      "island",
      "sky"
    ],
    "colour": "rgb(141 145 146)"
  },
  {
    "id": "jacques-cartier-river",
    "src": "/media/photos/jacques-cartier-river.webp",
    "width": 3840,
    "height": 2560,
    "alt": "A calm river winds between forested hills under a soft pink evening sky.",
    "blurDataURL": "data:image/webp;base64,UklGRlQAAABXRUJQVlA4IEgAAADwAQCdASoQAAsAA4BaJQBOgCIJ6MtewWAA/k6IzOenhTyVnJKJeF9sPLlje6caYvHZO4HYoWZxundY94yXug9FUtIbDPdoAAA=",
    "credit": {
      "title": "Jacques-Cartier River at dusk between forested slopes",
      "author": "Wilfredo Rodríguez (Wilfredor)",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Jacques-Cartier_River_at_dusk_between_forested_slopes.jpg",
      "licence": "CC0"
    },
    "tags": [
      "forest",
      "mountain",
      "river"
    ],
    "colour": "rgb(97 91 75)"
  },
  {
    "id": "lake-ontario-driftwood",
    "src": "/media/photos/lake-ontario-driftwood.webp",
    "width": 3840,
    "height": 2563,
    "alt": "Driftwood lies on a pebble beach beneath green trees beside a pale blue lake.",
    "blurDataURL": "data:image/webp;base64,UklGRmIAAABXRUJQVlA4IFYAAADwAQCdASoQAAsAA4BaJQBOgCF5eH7xzAAA/vXuuM1KFUjN6IVO32yqKcRSxi/h3I4W1ae4fNzgToj2BD7NZTTZsdT5Ea1ZfWUmx9Ty2HQUgzKm36gAAA==",
    "credit": {
      "title": "Lake Ontario - Flickr - Mustang Joe",
      "author": "Mustang Joe",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Lake_Ontario_-_Flickr_-_Mustang_Joe.jpg",
      "licence": "CC0"
    },
    "tags": [
      "lake",
      "beach",
      "forest"
    ],
    "colour": "rgb(110 120 109)"
  },
  {
    "id": "consecon-shoreline",
    "src": "/media/photos/consecon-shoreline.webp",
    "width": 3840,
    "height": 2160,
    "alt": "Turquoise waves roll onto a pebble beach beside a leaning bare tree.",
    "blurDataURL": "data:image/webp;base64,UklGRlQAAABXRUJQVlA4IEgAAADwAQCdASoQAAkAA4BaJYgCdAEDl3kZWFgA/upGQTH8cNycDoBBZqTfYb1fZai8fjEhcFmaSZwUG++WZdzNCDEZfhPVfYx1gAA=",
    "credit": {
      "title": "Lake Ontario Shoreline - Near Consecon, Prince Edward County",
      "author": "Wiki.cullin",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Lake_Ontario_Shoreline_-_Near_Consecon%2C_Prince_Edward_County.jpg",
      "licence": "CC0"
    },
    "tags": [
      "lake",
      "beach",
      "sky"
    ],
    "colour": "rgb(128 149 169)"
  },
  {
    "id": "misty-pine-forest",
    "src": "/media/photos/misty-pine-forest.webp",
    "width": 3840,
    "height": 2560,
    "alt": "Low cloud settles over a dark pine forest on a quiet morning.",
    "blurDataURL": "data:image/webp;base64,UklGRj4AAABXRUJQVlA4IDIAAACwAQCdASoQAAsAA4BaJaQAAxZcOCMAAP71PDyFi/AKiMJuKT+t7ctzx8JKDqi6BcEAAA==",
    "credit": {
      "title": "Misty Mornings (Unsplash)",
      "author": "Christopher Burns",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Misty_Mornings_(Unsplash).jpg",
      "licence": "CC0"
    },
    "tags": [
      "forest",
      "sky",
      "mist"
    ],
    "colour": "rgb(157 158 158)"
  },
];

/**
 * Which photo each page shows, one photo per page and no photo on two pages.
 * Keys are the page ("home", "sell", ...) and, for a guide, its slug. Pages
 * read their photo from here, so swapping one is a one-word change. photo() throws on an
 * unknown id, so a typo fails the build.
 */
export const pagePhotos: Record<string, string> = {
  home: "inle-lake-sunrise",
  about: "tropical-bay-leaves",
  sell: "orange-sunrise-reflection",
  buy: "coral-shore-bay",
  schedule: "quebec-autumn-hillside",
  contact: "lake-matheson-dawn",
  faq: "rocky-lagoon",
  "condition-guide": "sunlit-cedar-forest",
  privacy: "palm-coast",
  terms: "lake-ontario-blue-dawn",
  credits: "fern-stream",
  guides: "crystal-beach-clouds",
  "card-show-tips": "lake-ontario-driftwood",
  "graded-pokemon-cards": "oldman-lake-morning",
  "identify-a-pokemon-card": "misty-pine-forest",
  "japanese-pokemon-cards": "bright-blue-waves",
  "old-pokemon-cards": "gatineau-autumn-trail",
  "sealed-pokemon-product": "consecon-shoreline",
  "spot-a-fake-pokemon-card": "fog-over-lake",
  "store-and-ship-pokemon-cards": "jacques-cartier-river",
  "valuable-pokemon-cards": "autumn-canopy-gold",
  "where-to-sell-pokemon-cards": "ottawa-river-shore",
};

/**
 * Ambient clips. These two are slow camera drifts rendered from the CC0 photos
 * above with ffmpeg, because stock footage could not be downloaded. They carry
 * the photo's own credit. Replace them with real footage whenever you like.
 */
export const videos: readonly VideoClip[] = [
  {
    id: "waves-drift",
    poster: "/media/videos/waves-drift-poster.webp",
    width: 3840,
    height: 2160,
    seconds: 12,
    sources: { hd: "/media/videos/waves-drift-1080.mp4", uhd: "/media/videos/waves-drift-2160.mp4" },
    alt: "A slow drift over waves rolling onto a sandy beach.",
    credit: photo("tropical-beach-waves").credit,
    tags: ["ocean", "beach", "island"],
  },
  {
    id: "waterfall-drift",
    poster: "/media/videos/waterfall-drift-poster.webp",
    width: 3840,
    height: 2160,
    seconds: 12,
    sources: { hd: "/media/videos/waterfall-drift-1080.mp4", uhd: "/media/videos/waterfall-drift-2160.mp4" },
    alt: "A slow drift across a small waterfall among mossy branches.",
    credit: photo("forest-waterfall").credit,
    tags: ["waterfall", "forest"],
  },
];

/** Look a photo up by id. Throws on an unknown id, so a typo fails the build. */
export function photo(id: string): Photo {
  const found = photos.find((item) => item.id === id);
  if (!found) throw new Error(`Unknown photo "${id}". See src/data/media.ts for the list.`);
  return found;
}

/** Look a video clip up by id. Throws on an unknown id, so a typo fails the build. */
export function video(id: string): VideoClip {
  const found = videos.find((item) => item.id === id);
  if (!found) throw new Error(`Unknown video "${id}". See src/data/media.ts for the list.`);
  return found;
}
