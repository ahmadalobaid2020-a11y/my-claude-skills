---
name: instagram-brand-ad
description: Design a ready-to-post Instagram ad (1080x1350 post or 1080x1920 story, PNG) for a business in its own visual identity, read from its Instagram account - logo, colours, fonts, photo style, real prices, phone and website from the bio. Copy in Kuwaiti dialect by default. Also creative variants (camera screen, ticket, menu, script page), a services grid post and a magazine cover. Use for "سولي تصميم إعلان لحساب", "إعلان انستقرام بنفس هويتهم", "صمم بوست لحساب @...", "نسخة ستوري", "بوست الخدمات", "غلاف مجلة", "Instagram ad in their brand".
---

# instagram-brand-ad

Read a business's Instagram account, learn its identity, then build the ad as an HTML page and render it to PNG.
The user's original prompts are kept word for word in `prompts.md` beside this file.

## Inputs

Ask only for what is missing:

- the account handle (`@name`)
- the service or offer to advertise
- format: post 1080x1350 (default) or story 1080x1920
- dialect: Kuwaiti by default

## 1. Collect the account

Work in a folder in the user's working directory, e.g. `ads/<handle>/`, with `assets/` inside it.

1. **Profile screenshot.** Open `https://www.instagram.com/<handle>/` in the browser (Playwright) and save `assets/profile.png`. Instagram often blocks cloud containers or shows a login wall. If so, do not fight it: go on with step 2, and ask the user for a screenshot only if the scraped data is not enough to see the look of the grid.
2. **Profile and posts.** Use an Instagram scraper through Apify (`search-actors` for an Instagram profile scraper and a post scraper, read the input schema with `fetch-actor-details`, then `call-actor`). Get: name, bio, phone, website and other links in the bio, the profile picture in full size, and the latest 30-50 posts with image URLs and captions.
3. **Download** the profile picture as `assets/logo.jpg` and the best 6-12 post images into `assets/`. "Best" means sharp, well lit, showing the product, place or person, and with little or no text burned in. Look at each downloaded image with Read before using it.
4. **Logo.** The profile picture is usually the logo. If it is a photo and not a logo, look for the logo in the posts or highlights; if there is none, set the business name in type and say so.

## 2. Read the identity

Write `brand.md` in the folder before designing, from what the images show, not from guesses:

- colours: 2-4 hex values sampled from the logo and the designed posts (background, main, accent, text)
- type: the kind of Arabic and Latin faces they use (geometric, kufi, naskh, handwritten, serif) and the closest Google Fonts match (e.g. Tajawal, Cairo, IBM Plex Sans Arabic, Almarai, Readex Pro, Noto Kufi Arabic, Aref Ruqaa)
- layout habits: frames, rounded corners, photo-heavy or type-heavy, where the logo sits, badges, patterns
- voice: how they write captions (formal, playful, short), emoji use, recurring phrases
- contacts: phone, WhatsApp, website exactly as in the bio

## 3. Real prices only

Read prices, packages and offers from the post captions and from text inside the post images (open the images and read them).
Use only prices found there, and note which post each one came from.
Never invent a price, a discount, a date or an offer. If the account shows no price for the service, design without one (e.g. "اسأل عن السعر" / "للحجز والاستفسار") and tell the user.
If two posts disagree, use the newer one and say so.

## 4. Write the copy

- Kuwaiti dialect, short and spoken: a headline of 2-6 words, one supporting line, the offer, one call to action ("احجز الحين", "دز لنا واتساب", "لا تطوفك").
- Match the account's own tone from `brand.md`.
- Put the phone number and the website from the bio on the design, digits exactly as written there.
- No claims the account does not make itself.

## 5. Build and render

1. Write `ad.html` in the folder: a fixed-size page (`width:1080px; height:1350px; margin:0; overflow:hidden`), `dir="rtl"`, fonts loaded from Google Fonts, images referenced from `assets/`. Use the colours, type and layout habits from `brand.md`, so it looks like their next post and not like a template.
2. Render:
   `node ~/.claude/skills/thumbnail/scripts/render.cjs ad.html ad.png --width 1080 --height 1350 --preview 400`
   (the script's note about YouTube's 2 MB limit does not apply here).
3. Open `ad.png` and the 400px preview with Read. Check: headline readable at phone size, Arabic joined and right-to-left, no clipped text, logo clear, phone and website correct, colours match the account. Fix and re-render until all pass. If the script warns that a font failed to load, pick another font and re-render.
4. Deliver the PNG to the user. Do not publish anything to Instagram unless the user asks and confirms the exact image and account.

## Follow-ups

| Request | What to do |
| --- | --- |
| **3 more creative ideas** ("أفكار أكثر إبداع") | Three more ads for the same offer, each a different concept in the same identity: camera viewfinder screen, entry ticket, menu, screenplay page, or another idea that suits the business. Files `ad-idea-1.png` ... `ad-idea-3.png`. Same copy facts, same contacts. |
| **Story** ("نسخة ستوري") | Same design at 1080x1920 (`--width 1080 --height 1920`). Rebuild the layout for the tall frame, do not stretch. Keep all text and the logo out of the top 250px and the bottom 340px, which Instagram covers. |
| **Services post** ("بوست الخدمات") | A grid of photos from their account, one per service, each with the service name in Arabic and English, and a booking button at the bottom. List only services the account really shows. |
| **Magazine cover** ("غلاف مجلة") | The account name large across the top as the masthead, the person or product in front of it (cut out with a background-removal tool if one is available, so the subject overlaps the masthead), services down the side as cover lines. |
| **Quick edit** ("تعديل سريع") | Change only what was asked (bigger headline, clearer offer, new background colour) in the same HTML and re-render. Keep the identity: if the new colour is not in their palette, use it as the background and keep their logo, fonts and accent. |

Use only photos, logos and faces from the account the user is designing for, or ones the user supplies.
