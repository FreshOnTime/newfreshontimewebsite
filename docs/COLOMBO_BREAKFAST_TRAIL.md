# Colombo breakfast trail

Single public route: /food-map/colombo-breakfast-trail. Three Colombo 7 editorial stops, no account requirement. Existing editorial IDs dept-coffee and cafe-kumbuk are reused; Upali's is a source-backed editorial stop rather than a fabricated supplier or approved prospect. The repository does not establish a published live directory ID for every venue. No database records are created or changed. Stops use exact allowlisted fragment links to this same public page in existing Saved Picks and Passport stores. Existing guest saves can be imported into an account by the existing Saved Picks workflow. Passport entries belong to the current browser and guest or account. Signing in keeps guest entries separate. Signed-in members can sync manually.

Sources checked 2026-12-03:
- Upali's: https://order.upalis.com/menu/breakfast ; address https://order.upalis.com/ ; coordinates https://mapcarta.com/W233596648
- Café Kumbuk: https://www.cafekumbuk.com/menu ; address https://www.cafekumbuk.com/contact ; coordinates https://www.kiik.lk/cafe-kumbuk ; breakfast burrito https://www.ubereats.com/lk/store/cafe-kumbuk/XMOohoUBQdCgLThZLhGkpw
- Department of Coffee: https://deptofcoffee.lk/brunch/ ; address https://deptofcoffee.lk/locations/ ; coordinates https://lk.geoview.info/department_of_coffee%2C11675770795n

The breakfast map uses a first-party static SVG with interactive buttons over the mapped venues. The full map link opens the selected coordinates on OpenStreetMap. Directions open Google Maps for the venue and address. If the image fails, the venue selector and all actions still work. Directory maps retain their existing opt-in behavior.

## Map credit and maintenance

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), licensed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The local street illustration uses roads, paths, building outlines, green spaces and water from the [Colombo extract](https://api.openstreetmap.org/api/0.6/map?bbox=79.8568,6.9030,79.8730,6.9158) retrieved 2026-12-12. Names are shortened to fit. FreshPick supplies the independent venue selection.

Keep the 640 × 460 view box and geographic transform in BreakfastTrail aligned. The center is 6.909435 N, 79.864245 E, with 46603.37778 horizontal units per degree east and 46944.3 vertical units per degree south. Redraw the map and check pin spacing on phones if the trail moves outside these bounds. The map shows locations only. Check current menus and addresses with each venue.

GA events contain only public trail/stop IDs when configured; share initiated does not mean a message was sent. Default share includes public title and URL, opt-in progress includes a count only. Existing GA lazy loading may miss early events. No private saved picks, profile IDs or Passport notes included.

The breakfast browser test covers both viewport sizes, selecting and reloading a stop, save and stamp persistence, mocked native sharing and clipboard, map rendering without tile requests, and directions when the image fails. Check external navigation and physical venue details separately when updating this guide.
