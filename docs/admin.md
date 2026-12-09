# Admin (content editor)

The admin at `/admin` edits information pages and diary posts. It isn't linked from the store.

## Set the admin password

1. In a terminal in the project folder, run `npm run admin:hash-password`.
2. Type the password. Typing is hidden. Use at least 12 characters.
3. Copy the `ADMIN_PASSWORD_HASH=...` line it prints into `.env.local`.
4. Restart the dev server.

Until `ADMIN_PASSWORD_HASH` is set, sign-in is off and the admin stays closed.

`SESSION_SECRET` signs the session cookie. It needs 32 or more characters. To make one, run `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` and put the output in `.env.local` as `SESSION_SECRET=`.

## Drafts and live copies

- Every page and post has a draft and a live copy. Save draft changes only the draft. Publish copies the draft live. Unpublish removes the live copy and keeps the draft.
- A live page keeps its web address. Unpublish it first to change the address.
- Preview opens the last saved draft in a new tab, with a banner and an Exit preview button. Visitors never see drafts.

## Seed content

`npm run seed:cms` adds the placeholder pages and posts from `docs/seed` as live content. Entries that already exist are skipped, so it's safe to run again. Replace the placeholder text before launch.

## Homepage layout

From the top: the category bar, the hero, The Papaya Stack, the reels, the collection tiles and the closing tiles.

The category bar shows Shop All, then every Shopify collection that has products. To change the order, open Content, move the categories up or down under Category bar, then publish. A new collection joins at the end by itself. Each collection gets a drawing picked from words in its name (necklace, earring, bracelet, ring, anklet, long, minimal or everyday). Any other collection gets a plain charm drawing; tie, scarf, knot and cord styles get a tied cord.

## The Papaya Stack

Styled pictures on the homepage, in a carousel, that a shopper can buy as a set. In the admin, open Content and find The Papaya Stack.

1. Choose Add a stack picture and upload a JPEG, PNG or WebP of up to 20 MB.
2. Name the stack.
3. Pick up to 8 products that are worn in the picture. The list holds up to 250 published products.
4. Use Move up and Move down to set the order. Add up to 12 stacks.
5. Save the draft and Preview it, then Publish.

Each stack gets its own page at `/stacks/<id>` with a Shop the Stack button, which adds one of each piece to the bag. A sold-out piece is left out, and a stack with no published pieces is hidden. The total is the sum of the product prices. For a bundle discount, create a discount code in Shopify.

## Product page dropdowns

Under Product page, edit the Shipping information and Founder's note dropdowns shown under the buy button on every product. Empty text hides a dropdown. Saving takes effect at once. Keep the shipping text in step with the charges under Shipping.

## Reviews and contact messages

- Shoppers leave reviews on a product page. Each one waits under Reviews until you approve it. Only approved reviews show, with the name but never the email.
- Messages from the contact form arrive under Inbox.
- Both pages have a Wording on the site panel for titles, text and thank-you messages, and a switch to close the form.
- Both are stored in Shopify as app metaobjects. Each visitor can send three of each in ten minutes.

## Known limits

- The sign-in lockout (five wrong passwords, then 15 minutes) counts in memory, so each server instance keeps its own count. Move it to shared storage before launch.
- There is one shared password, so the admin keeps no record of who made a change.
- New contact messages and reviews send no email. Check Inbox and Reviews in the admin.
- The homepage editor (Content) sets the hero video, the hero text, the collections heading and the two tiles. Video and picture uploads need the `read_files` and `write_files` Admin API scopes.
- `proxy.ts` sends a visitor with no session cookie to the sign-in page before any admin page runs. It checks only that the cookie exists. Each page and action still verifies the session itself.
