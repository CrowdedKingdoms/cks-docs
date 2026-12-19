---
slug: brand
sidebar_position: 2
title: Brand and attribution
---

# Brand and attribution

Every App shows the credit **Powered by Crowded Kingdoms** where it's publicly accessible. Until your Organization has paid $2,000 in Fees, the credit must be visible: players see it as they use the App. After that, it can be less prominent, such as in the credits. This page covers when the credit is required, where it goes, the credit marks you can use, and how to add one to a web page or a game.

For logos, colors, and company facts, see the [press kit](https://crowdedkingdoms.com/press-kit.html).

## When the credit is required

Section 3.6 of the [Free Tier and Billing Basis](https://crowdedkingdoms.com/billing-basis.html) sets the rule. This summary doesn't replace it.

| Topic | Rule |
| --- | --- |
| **Required** | Every App shows the credit, where it's publicly accessible. |
| **Until $2,000** | The credit is visible: your players or other users see it as they use the App, without looking for it. |
| **From $2,000** | Every App in the Organization can show the credit less prominently, where users can find it if they look, such as the credits. |
| **What counts toward $2,000** | Fees your Organization has paid from its Wallet since it was created, out of money it added to the Wallet: top-ups and automatic top-ups, not counting any tax, less refunds and chargebacks. Fees count as paid from money added before any credit. Fees paid with Promotional Credits, credits from Crowded Kingdoms, or markup payouts don't count, and neither do charges for the Crowdy Studio agent's model usage. |
| **How it's checked** | Crowded Kingdoms works out your Organization's total from its Wallet records, and may show it in your account with the credit that applies. |
| **Who doesn't need it** | An Organization that is exempt from billing, or whose written agreement with Crowded Kingdoms says so. |
| **When it starts** | December 31, 2026: 30 days after Section 3.6 was added on December 1, so the credit can go into an App's next build. |
| **If an App doesn't show it** | Crowded Kingdoms may lower the Organization's tier or reduce or end its free allowances (Billing Basis Section 3.5). The credit itself carries no charge. |

## Where the credit goes

### Until $2,000: where users see it

Put the credit where your players or other users see it as they use your App, without looking for it:

- The main menu
- A loading screen
- The screen during play, for example in a corner

The credit doesn't need to be on the first screen, interrupt play, or use a logo.

### From $2,000: where users can find it

You can move the credit somewhere less prominent, as long as your players or other users can find it if they look:

- The credits
- An about screen
- A settings menu

If your App has no screen or menu of its own, such as a headless agent world, show the credit where its users find information about it, such as its website or store page. Until $2,000, put it where visitors see it without looking for it.

## Text or a credit mark

Text is enough. Write it exactly: `Powered by Crowded Kingdoms`.

To show it as a graphic, use one of the five credit marks. Each comes in four colorways: color on dark, color on light, black, and white.

| Layout | Show it at | Size at 1x | Use it in | Preview |
| --- | --- | --- | --- | --- |
| Signature | 84 px tall | 246 × 84 px | Menus and about screens | <img src="/brand/credit/signature/ck-signature-on-dark.svg" alt="Signature credit mark, color, on dark" height="40" style={{background: '#030405', padding: '8px', borderRadius: '6px'}} /> |
| Title card | 160 px tall | 312 × 160 px | Startup and loading screens | <img src="/brand/credit/title-card/ck-title-card-on-dark.svg" alt="Title card credit mark, color, on dark" height="40" style={{background: '#030405', padding: '8px', borderRadius: '6px'}} /> |
| Inline | 36 px tall | 362 × 36 px | Website and documentation footers | <img src="/brand/credit/inline/ck-inline-on-dark.svg" alt="Inline credit mark, color, on dark" height="40" style={{background: '#030405', padding: '8px', borderRadius: '6px'}} /> |
| Nameplate | 68 px tall | 270 × 68 px | Launchers and game artwork | <img src="/brand/credit/nameplate/ck-nameplate-on-dark.svg" alt="Nameplate credit mark, color, on dark" height="40" style={{background: '#030405', padding: '8px', borderRadius: '6px'}} /> |
| Cartridge | 96 px tall | 221 × 96 px | Retro games and mod menus | <img src="/brand/credit/cartridge/ck-cartridge-on-dark.svg" alt="Cartridge credit mark, color, on dark" height="40" style={{background: '#030405', padding: '8px', borderRadius: '6px'}} /> |

Download all five, as SVG and as PNG at 1x, 2x, and 4x: [CK-Developer-Credit-Pack.zip](pathname:///brand/CK-Developer-Credit-Pack.zip) (1.0 MB). Each file is also at `https://docs.crowdedkingdoms.com/brand/credit/<layout>/`, named `ck-<layout>-<colorway>.svg` or `ck-<layout>-<colorway>-<height>h.png`, where the colorway is `on-dark`, `on-light`, `black`, or `white`.

The nameplate and cartridge have a solid face, so they can sit over artwork. The other three have transparent backgrounds.

## Add the credit

### Web pages and CrowdyJS apps

Ship the SVG with your app, and link the credit to the Crowded Kingdoms website:

```html
<a href="https://crowdedkingdoms.com" target="_blank" rel="noopener">
  <img src="/credit/ck-signature-on-dark.svg" height="84"
       alt="Powered by Crowded Kingdoms">
</a>
```

Use `ck-inline-on-light.svg` or `ck-inline-on-dark.svg` at `height="36"` in a page footer.

### Unreal Engine

1. Import the 2x PNG of your layout, for example `ck-signature-on-dark-168h.png`.
2. In the texture's details, set **Texture Group** to **UI**, **Mip Gen Settings** to **NoMipmaps**, and **Compression Settings** to **UserInterface2D (RGBA)**.
3. In your credits or menu widget, add an **Image** widget, set its **Brush** image to the texture, and set **Image Size** to the layout's size at 1x (246 × 84 for the signature).

### Other engines and C++ clients

Import the PNG with its alpha channel as a UI texture, and draw it at the layout's size at 1x. Use the 2x file on high-density screens and the 4x file for 4K interfaces. In Godot, use a **TextureRect** with **Expand Mode** set to **Ignore Size** and **Stretch Mode** set to **Keep Aspect Centered**.

## Rules

- Write the credit word for word, or use a credit mark as supplied. Scale it proportionally; don't recolor, redraw, or rearrange it.
- Use the color versions on matching backgrounds, and the black or white version where only one color works.
- Leave clear space of at least a quarter of the credit's height on every side.
- On the web, link the credit to `https://crowdedkingdoms.com`.
- Keep Crowded Kingdoms names, the mark, and look-alikes out of your App's name, icon, domain, and store listing title.
- The credit says your App runs on CK Spatial Fabric. Don't suggest that Crowded Kingdoms endorses, sponsors, or is responsible for your App.

Section 7 of the [SDK Developer Terms](https://crowdedkingdoms.com/sdk-terms.html) permits the credit's use of the Crowded Kingdoms name.

## Brand files for everything else

For integrations, dashboards, and demos that use the Crowded Kingdoms look, the [press kit](https://crowdedkingdoms.com/press-kit.html) has the logos, color tokens ([CSS](https://crowdedkingdoms.com/press-kit/tokens/ck-tokens.css) and [JSON](https://crowdedkingdoms.com/press-kit/tokens/ck-tokens.json)), and type. The logo is set in Montserrat ExtraBold and text in Inter, both free from Google Fonts.
