import { document, heading, paragraph, list, linkParagraph } from "./rich-text";

const aboutContent = document(
  heading("A considered space. A lasting story."),
  paragraph("Arusa is a portfolio furniture and interiors concept built around quieter forms, tactile surfaces and everyday rituals. The collection brings seating, lighting, living pieces and objects into one considered conversation."),
  heading("Start with the way you live"),
  paragraph("A room is more than the sum of its furniture. It is the place where the day begins, where people gather and where a quieter moment can happen. Our approach begins with those moments, then considers the proportions, materials and practical details that support them."),
  heading("Our point of view"),
  list(["Give each piece a clear purpose and enough space to be noticed.", "Build depth through the relationship between form, texture and light.", "Choose details that connect with everyday life rather than short-lived styling.", "Leave room for personal objects and for the room to evolve."]),
  heading("A collection in conversation"),
  paragraph("The lookbook shows how a chair, a compact living piece, a light and a small object can work together. It is an invitation to think in relationships: the height of a table beside a seat, the scale of a shade above a surface and the balance between open space and a more generous form."),
  heading("Stories for everyday spaces"),
  paragraph("Our journal explores the practical decisions behind a composed interior, from making a reading corner to working with colour and layered light. Each story offers a starting point that can be adapted to the room and the people who use it."),
  heading("About this collection"),
  paragraph("Arusa is presented as a demonstration portfolio. Product specifications and prices are illustrative catalogue content. The checkout is a simulation; no order, payment or real delivery booking is created."),
  linkParagraph("Explore the pieces in ", "our collection.", "/products"),
  linkParagraph("For a conversation about your space, ", "contact Arusa.", "/contact"),
);
const contactSeed = { email: "hello@arusa.example", phone: "", address: "Arusa concept studio\nJakarta, Indonesia\nDemonstration contact information", mapEmbedUrl: "" };

export { aboutContent, contactSeed };
