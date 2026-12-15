# Mata.chya

Static storefront reconstructed from the published pages. Serve dist as the web root with Python 3.

    python3 -m http.server 8000 --directory dist

Open http://localhost:8000/ in a browser. No build or package installation is required.

- Pages use dist/index.html and nested index.html files.
- dist/store.js handles menus, search and the local shopping cart.
- dist/catalog.js contains the ten product records. Keep prices on the HTML pages in sync.
- dist/_next/static contains CSS and fonts. Keep the underscore when copying.
- dist/images contains photographs and the logo.
- dist/sitemap.xml and dist/robots.txt use the private Sites address. Replace the hostname in both when publishing elsewhere.
- .openai/hosting.json identifies the Sites project.

The contact, custom gift and newsletter forms post to FormSubmit. Verify recipient activation and delivery before launch. The address is visible in HTML. Orders are enquiries, with no online payment processing.

Deploy at the root of a domain. For GitHub Pages use a custom domain or adapt root-relative paths for a project subdirectory. Keep the source archive private. Exclude dist/mata-source.zip from any public deployment.

Shared styles are in dist/theme.css. The checkout page uses FormSubmit for order requests and calculates delivery estimates in dist/store.js.
The Best sellers filter uses the four featured products as placeholders. Edit bestSellers in dist/catalog.js to use verified sales data.
