# Arusa complete seed dataset

The dataset enriches the existing 14 products and 4 stories. It does not create replacement product identities, change their names/slugs or swap covers. Specifications, dimensions and IDR prices are illustrative portfolio content, not verified manufacturer specifications or exchange-rate conversions. Product copy states this explicitly. Contact uses the reserved `.example` domain; there is no real inbox, telephone number or map destination in the sample contact data.

Products include a summary, category, numeric price, optional demonstration discount, SKU, materials/finish concept, illustrative dimensions, placement guidance, care and delivery preparation in validated rich text. Existing manually entered prices, non-default categories and richer content are preserved. Stories include multiple H2 sections, takeaways, SEO and internal links. About and contact data are filled only when missing.

`bun run cms:seed:complete` previews changes. `bun run cms:seed:complete --apply` enriches and publishes the existing catalogue, stories, About, Lookbook, Site and Home in one transaction. It does not send messages, create fake orders, add customer reviews or upload new files. Repeating the command does not duplicate records or regenerate unchanged revisions. The seeder publishes the current existing content; review any later editorial drafts before invoking `--apply` again.

For a new database, first run the existing bootstrap workflow (`db:migrate`, `admin:sync`, `cms:seed`, `cms:import --apply`). The complete seeder requires those identities and verified media to exist. Seed prices are IDR; if another currency is configured, existing numeric prices are retained, while any missing price must be supplied before applying the seed.
