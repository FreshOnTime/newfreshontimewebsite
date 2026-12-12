import { candidates, discover } from "../../scripts/discover-price-reports";
test("limits report candidates to official provider documents and detects changed formats", async () => {
  const links = candidates(
    "CBSL",
    '<a href="/a.pdf">A</a><a href="/a.pdf#p2">B</a><a href="https://cbsl.gov.lk.example.net/file.xls">C</a>',
  );
  expect(links).toEqual(["https://www.cbsl.gov.lk/a.pdf"]);
  await expect(
    discover(
      "DCS",
      async () =>
        new Response("No documents", {
          headers: { "Content-Type": "text/html" },
        }),
    ),
  ).rejects.toThrow("No document links");
});
