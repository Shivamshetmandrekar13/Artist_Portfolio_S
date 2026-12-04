/**
 * Saish's own artwork and photos, served from /public/assets as compressed
 * WebP. Local paths go through Next's image optimizer (next/image, or
 * `proxiedImage` for plain <img> and WebGL textures), so each screen downloads
 * a copy sized for it.
 */

export interface Artwork {
  src: string;
  title: string;
  alt: string;
}

const asset = (name: string) => `/assets/${name}.webp`;

/** Painted self-portrait, used on the Contact page. */
export const CONTACT_PORTRAIT = asset("Artist_contact_us");
/** Photo of the artist, used in the "Meet the Artist" section. */
export const ARTIST_PHOTO = asset("artist_main_picture");

export const ARTWORKS = {
  turbanElder: { src: asset("turban-elder-watercolour"), title: "Saffron Turban", alt: "Watercolour portrait of an elderly man in a saffron turban" },
  treeOfLife: { src: asset("uv-tree-of-life-mural"), title: "Tree of Life", alt: "UV-reactive mural of a glowing tree surrounded by flowers" },
  spectacles: { src: asset("portrait-man-with-spectacles"), title: "The Gentleman", alt: "Oil portrait of a man with spectacles and a moustache" },
  underwaterGarden: { src: asset("uv-underwater-garden-mural"), title: "Underwater Garden", alt: "UV-reactive mural of a glowing coral and cactus garden" },
  sofa: { src: asset("man-on-the-sofa"), title: "Afternoon Rest", alt: "Painting of a man seated on a sofa in a yellow room" },
  pinkRoom: { src: asset("pink-room-chair"), title: "The Empty Chair", alt: "Painting of a plastic chair in a pink room" },
  sevenHorses: { src: asset("seven-horses-sunset"), title: "Seven Horses", alt: "Seven white horses galloping under a sunset sky" },
  sepiaFamily: { src: asset("sepia-family-portrait"), title: "Family Album", alt: "Sepia-toned painted family portrait" },
  villageShop: { src: asset("village-shop-street"), title: "Village Shop", alt: "Painting of an elderly man resting outside a village shop" },
  restingMan: { src: asset("resting-man-blue-drape"), title: "Blue Drape", alt: "Figure study of a man reclining against a blue drape" },
  saree: { src: asset("woman-in-saree"), title: "Woman in Saree", alt: "Portrait of a woman in a purple saree holding a brass plate" },
  greenRoom: { src: asset("green-room-conversation"), title: "The Green Room", alt: "Painting of two people talking in a green room" },
  lakeside: { src: asset("lakeside-pines-landscape"), title: "Lakeside Pines", alt: "Landscape of pine trees beside a calm lake at dusk" },
  pencilElder: { src: asset("pencil-portrait-elder"), title: "Graphite Study", alt: "Pencil portrait of an elderly man in profile" },
  washbasin: { src: asset("washbasin-still-life"), title: "Washbasin", alt: "Still life painting of a white washbasin" },
  balcony: { src: asset("balcony-afternoon"), title: "Balcony Afternoon", alt: "Painting of a man lying on a sunlit balcony" },
  yellowRoom: { src: asset("yellow-room-study"), title: "The Yellow Room", alt: "Painting of the artist at work in a yellow room" },
  mirror: { src: asset("mirror-self-portrait"), title: "Mirror", alt: "Self-portrait reflected in a bathroom mirror" },
  procession: { src: asset("village-procession"), title: "Procession", alt: "Painting of a village festival procession" },
  judith: { src: asset("judith-caravaggio-study"), title: "After Caravaggio", alt: "Master study of Caravaggio's Judith Beheading Holofernes" },
  rajasthaniElder: { src: asset("rajasthani-elder-watercolour"), title: "Desert Elder", alt: "Watercolour portrait of an elderly man in a turban" },
  sneaker: { src: asset("canvas-sneaker"), title: "Canvas Sneaker", alt: "Realistic painting of a blue canvas high-top sneaker" },
} satisfies Record<string, Artwork>;

/** Every artwork, in a mixed order for grids and hero cards. */
export const ALL_ARTWORKS: Artwork[] = [
  ARTWORKS.saree,
  ARTWORKS.balcony,
  ARTWORKS.treeOfLife,
  ARTWORKS.turbanElder,
  ARTWORKS.yellowRoom,
  ARTWORKS.sevenHorses,
  ARTWORKS.spectacles,
  ARTWORKS.procession,
  ARTWORKS.lakeside,
  ARTWORKS.mirror,
  ARTWORKS.underwaterGarden,
  ARTWORKS.restingMan,
  ARTWORKS.rajasthaniElder,
  ARTWORKS.greenRoom,
  ARTWORKS.judith,
  ARTWORKS.sofa,
  ARTWORKS.villageShop,
  ARTWORKS.pencilElder,
  ARTWORKS.washbasin,
  ARTWORKS.pinkRoom,
  ARTWORKS.sepiaFamily,
  ARTWORKS.sneaker,
];
