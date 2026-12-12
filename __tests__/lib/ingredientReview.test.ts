import { contentInput } from "../../lib/discoveryContentValidation";
const draft = {
  kind: "ingredient",
  slug: "example",
  category: "Example",
  title: "Example",
  body: "Short",
  summary: "Definition",
  aliases: [],
  variations: [],
  relatedDishes: [],
  searchTerm: "",
  location: "",
  sourceName: "Source",
  sourceUrl: "https://example.org",
  startsAt: null,
  endsAt: null,
  published: false,
  confirmed: true,
};
test("short profiles stay drafts even when confirmed", () => {
  expect(contentInput.safeParse(draft).success).toBe(true);
  expect(contentInput.safeParse({ ...draft, published: true }).success).toBe(
    false,
  );
  expect(
    contentInput.safeParse({
      ...draft,
      published: true,
      summary: "description ".repeat(5),
      body: "verified context ".repeat(20),
      variations: ["preparation"],
    }).success,
  ).toBe(true);
});
