# Colombo breakfast trail

Single public route: /food-map/colombo-breakfast-trail. Three Colombo 7 editorial stops, no account requirement. Existing editorial IDs dept-coffee and cafe-kumbuk are reused; Upali's is a source-backed editorial stop rather than a fabricated supplier or approved prospect. The repository does not establish a published live directory ID for every venue. No database records are created or changed. Stops use exact allowlisted fragment links to this same public page in existing Saved Picks and Passport stores. Existing guest saves can be imported into an account by the existing Saved Picks workflow. Passport remains browser-local and separated by current guest/account, not synchronized or transferred on login.

Sources checked 2026-12-03:
- Upali's: https://order.upalis.com/menu/breakfast ; address https://order.upalis.com/ ; coordinates https://mapcarta.com/W233596648
- Café Kumbuk: https://www.cafekumbuk.com/menu ; address https://www.cafekumbuk.com/contact ; coordinates https://www.kiik.lk/cafe-kumbuk ; breakfast burrito https://www.ubereats.com/lk/store/cafe-kumbuk/XMOohoUBQdCgLThZLhGkpw
- Department of Coffee: https://deptofcoffee.lk/brunch/ ; address https://deptofcoffee.lk/locations/ ; coordinates https://lk.geoview.info/department_of_coffee%2C11675770795n

The shared FoodMap component adds a fixed, three-pin geographic overview (not a walking route), with optional OpenStreetMap street tiles; ordinary live and directory behavior remains unchanged. No tile downloads before opt-in. List/directions remain usable on failures. Existing cooked-food asset is clearly labelled illustrative, not venue photography. Confirm menu/location details before visiting. No new package, schema, auth, checkout, or game engine.

GA events contain only public trail/stop IDs when configured; share initiated does not mean a message was sent. Default share includes public title and URL, opt-in progress includes a count only. Existing GA lazy loading may miss early events. No private saved picks, profile IDs or Passport notes included.

Verification: dedicated unit cases and guest mobile/desktop Playwright script are added; CI visual workflow is wired to capture screenshots and exercise guest interactions with mocked native sharing/clipboard and map failure. Local checkout is unavailable in the authoring environment; lint, typecheck, build, unit tests, live browser/screenshots and real-account sync are not locally verified. Review CI status and screenshots, then independently check real native share, real directions, street tiles, logged-in save/import and production public-route access before merge. No deployment or merge was requested.
