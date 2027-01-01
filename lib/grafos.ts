import type { L } from "@/content/scenes";

const t = (es: string, en: string): L => ({ es, en });
/** Los nodos del flujo de verdad (Figma Weave, «AI Avatars System»), con sus textos originales. Medidas sobre un lienzo de 612 x 600. */
export type Node = { id: string; at: number; x: number; y: number; w: number; h: number; n?: number; name: L; text?: string[]; img?: string; tube?: boolean; by?: string; vid?: string; pos?: string };
const FLUJO: Node[] = [
  { id: "ficha", at: 0.25, x: 0, y: 0, w: 186, h: 278, n: 1, name: t("Características", "Characteristics"), text: ["Gender: woman", "Age: 30", "Ethnicity / Skin tone: latina", "Hair Style: straight", "Hair Colour: brown", "Clothing Style: casual", "Mood / Emotion: smirk", "Environment / Setting: sitting casually on a yoga mat at home", "Lighting: Normal iphone camera", "Style / Medium: Iphone"] },
  { id: "prompt", at: 1, x: 0, y: 326, w: 186, h: 232, n: 2, name: t("Prompt de la imagen", "Image prompt"), text: ["portrait of an attractive Latina woman in her 30s with straight brown hair, wearing casual clothing and smirking slightly, upper-body view with her full face in frame and hands naturally out of view, standing casually on a yoga mat at home, normal iPhone camera lighting, iPhone photograph."] },
  { id: "avatar", at: 1.55, x: 232, y: 30, w: 148, h: 298, n: 3, name: t("Avatar", "Avatar"), img: "avatar", by: "Higgsfield Soul" },
  { id: "producto", at: 1.55, x: 232, y: 386, w: 148, h: 190, n: 4, name: t("Producto", "Product"), img: "producto", tube: true },
  { id: "guion", at: 2.15, x: 426, y: 0, w: 148, h: 210, n: 6, name: t("Guion del vídeo", "Video script"), text: ["Generate a short, natural UGC-style video based on the provided reference image.", "She says: “Okay, I need to tell you something kinda weird… I’m not real like… I’m literally AI.”"] },
  { id: "junto", at: 2.3, x: 426, y: 256, w: 148, h: 298, n: 5, name: t("Avatar con producto", "Avatar + product"), img: "avatar-producto", by: "Nano Banana Pro" },
];
/** de, a, color del cable y en qué momento se conecta (segundos). Lado: d = derecha, a = abajo, i = izquierda, r = arriba */
export type Edge = [string, string, "texto" | "imagen", number, string, string, number?, number?];
const CABLES: Edge[] = [
  ["ficha", "prompt", "texto", 0.75, "a", "r"], ["prompt", "avatar", "texto", 1.25, "d", "i", 0.2, 0.3], ["avatar", "junto", "imagen", 1.95, "d", "i", 0.3, 0.16],
  ["producto", "junto", "imagen", 1.95, "d", "i", 0.35, 0.3], ["guion", "video", "texto", 2.75, "d", "i", 0.22, 0.34], ["junto", "video", "imagen", 2.75, "d", "i", 0.2, 0.52],
];

/** Un avatar, muchas versiones: cada fila es la misma persona. El texto es la instrucción de verdad del workflow. Lienzo de 960 x 600. */
const VIDAS: Node[] = [
  { id: "a0", at: 0.1, x: 0, y: 8, w: 178, h: 270, n: 1, name: t("Avatar", "Avatar"), img: "p-monte" },
  { id: "a1", at: 0.7, x: 226, y: 24, w: 164, h: 252, name: t("En el parking", "At the car park"), vid: "va-coche" },
  { id: "a2", at: 1.1, x: 416, y: 0, w: 164, h: 252, name: t("En el puerto", "At the marina"), vid: "va-puerto" },
  { id: "a3", at: 1.5, x: 606, y: 24, w: 164, h: 252, name: t("Frente al espejo", "In the mirror"), vid: "va-espejo" },
  { id: "a4", at: 1.9, x: 796, y: 0, w: 164, h: 252, name: t("En un rodaje", "On a film set"), vid: "va-rodaje" },
  { id: "b0", at: 0.45, x: 86, y: 322, w: 178, h: 270, n: 2, name: t("Otro avatar", "Another avatar"), img: "p-sofa" },
  { id: "b1", at: 1.05, x: 312, y: 346, w: 196, h: 212, name: t("La instrucción", "The instruction"), text: ["Change the girl from the first image with the girl from the second image, keep the rest of the image the same, keep the outfit, the black dress, she is not wearing headphones."] },
  { id: "b2", at: 1.6, x: 556, y: 318, w: 164, h: 252, name: t("En la calle", "On the street"), vid: "va-calle" },
  { id: "b3", at: 2, x: 746, y: 342, w: 164, h: 252, name: t("En el coche", "In the car"), vid: "av-morado", pos: "50% 30%" },
];
const VIDAS_C: Edge[] = [
  ["a0", "a1", "imagen", 0.45, "d", "i", 0.5, 0.5], ["a1", "a2", "imagen", 0.9, "d", "i", 0.35, 0.5], ["a2", "a3", "imagen", 1.3, "d", "i", 0.6, 0.4], ["a3", "a4", "imagen", 1.7, "d", "i", 0.35, 0.5],
  ["b0", "b1", "imagen", 0.85, "d", "i", 0.5, 0.5], ["b1", "b2", "texto", 1.4, "d", "i", 0.45, 0.5], ["b2", "b3", "imagen", 1.8, "d", "i", 0.6, 0.4],
];

/** De una foto de referencia a avatares nuevos. La foto es de una persona real: se guarda ya desenfocada. */
const IDEA: Node[] = [
  { id: "ref", at: 0.1, x: 0, y: 96, w: 214, h: 386, n: 1, name: t("Foto de referencia", "Reference photo"), img: "i-ref" },
  { id: "desc", at: 0.85, x: 268, y: 130, w: 212, h: 318, n: 2, name: t("Prompt", "Prompt"), by: "ChatGPT", text: ["A cinematic, hyperrealistic UGC-style selfie of a young Dominican woman in her mid-20s, captured in bright indoor natural light near a large window. She has a deep, warm brown complexion with glowing skin, long box braids pulled back neatly, and soft baby hairs framing her face. Her expression is playful and slightly pouty…"] },
  { id: "n1", at: 1.7, x: 540, y: 0, w: 186, h: 292, n: 3, name: t("Avatar nuevo", "New avatar"), img: "i-1", pos: "50% 20%" },
  { id: "n2", at: 2.05, x: 540, y: 308, w: 186, h: 292, name: t("Otra versión", "Another take"), img: "i-2", pos: "50% 45%" },
  { id: "n3", at: 2.4, x: 754, y: 100, w: 206, h: 382, name: t("Y ya habla", "And now it talks"), vid: "av-trenzas" },
];
const IDEA_C: Edge[] = [
  ["ref", "desc", "imagen", 0.55, "d", "i"], ["desc", "n1", "texto", 1.4, "d", "i", 0.3, 0.5], ["desc", "n2", "texto", 1.75, "d", "i", 0.7, 0.5], ["desc", "n3", "texto", 2.1, "d", "i", 0.5, 0.525],
];

export type Graph = { w: number; nodes: Node[]; edges: Edge[]; end?: boolean };
export const graphs: Record<"flujo" | "vidas" | "idea", Graph> = { flujo: { w: 612, nodes: FLUJO, edges: CABLES, end: true }, vidas: { w: 960, nodes: VIDAS, edges: VIDAS_C }, idea: { w: 960, nodes: IDEA, edges: IDEA_C } };

/** Los diez avatares del curso, con el principio de su prompt original. talk: el vídeo en el que ese avatar habla */
export const ten: { img: string; talk?: string; text: string }[] = [
  { img: "p-azul", talk: "av-azul", text: "A highly realistic, candid iPhone-style vertical portrait of a beautiful 26-year-old Latina woman sitting inside a car during bright daylight. She wears a light blue fitted tank top with thin straps. Her straight brown hair is neatly parted in the middle and tucked behind her ears, conveying a clean and confident look." },
  { img: "p-senor", talk: "av-senor", text: "A spontaneous, hyperrealistic close-up selfie of an African American man outdoors in natural midday daylight, holding the camera himself slightly upward, creating a candid, genuine moment. He wears clear eyeglasses and a light gray long-sleeve shirt with visible fabric texture." },
  { img: "p-gorra", talk: "av-gorra", text: "A cinematic, hyperrealistic selfie of a 35-year-old average American man sitting casually in his car during golden hour. Warm sunlight streams gently through the windshield, casting a natural, golden glow across his face, revealing subtle skin textures like pores and warmth." },
  { img: "p-cafe", text: "A spontaneous, candid iPhone photograph of a handsome 30-year-old American man inside a bright, modern coffee shop, taking a relaxed selfie. He wears a simple fitted black t-shirt made of finely textured fabric, layered with delicate silver chains that subtly catch soft natural daylight streaming through large windows." },
  { img: "p-lila", text: "A spontaneous, candid indoor portrait of a 40-year-old Caucasian woman standing casually in a cozy home environment with white doors and soft beige walls softly blurred in the background. She has long, straight blonde hair with subtle highlights that frame her face naturally." },
  { img: "p-sofa", text: "A highly realistic, candid iPhone-style vertical portrait of a beautiful 26-year-old Latina woman sitting casually on a beige couch at home. She wears a loose white crop top and soft gray sweatpants, showcasing the natural fabric textures. Warm, diffused afternoon light streams softly through a nearby window." },
  { img: "p-verde", talk: "av-verde", text: "A candid, spontaneous close-up portrait of a 45-year-old Caucasian man indoors, shot from a slightly low angle typical of an informal iPhone selfie. He has short, curly dark hair and a full salt-and-pepper beard, wearing a dark green short-sleeve polo shirt featuring a subtle white trim pocket accent." },
  { img: "p-parka", text: "A hyperrealistic, cinematic iPhone-style selfie of a Hispanic woman in her late 20s standing chest-up outdoors on a cloudy day. Her dark brown hair naturally falls past her shoulders with subtle wind movement and a few loose strands framing her face. She wears a light brown puffer jacket layered over a cream top." },
  { img: "p-monte", talk: "av-monte", text: "A spontaneous, candid medium close-up selfie of a young Caucasian woman with slightly tousled hair, softly smiling with gentle warmth. She wears a soft lavender sports bra top paired with a delicate thin necklace and subtle white wireless earbuds. The warm golden hour sunlight naturally illuminates her glowing skin." },
  { img: "p-rosa", text: "A spontaneous, candid portrait of a light brown-skinned Afro Venezuelan woman standing indoors in a softly lit modern bedroom. She wears a delicate pink floral slip dress trimmed with white lace, complemented by simple diamond stud earrings and a dainty necklace. Her long hair falls in loose waves with warm subtle highlights." },
];
