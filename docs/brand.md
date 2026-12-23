---
slug: brand
sidebar_position: 2
title: Brand and attribution
---

# Brand and attribution

If your Organization uses the free tier, Crowded Kingdoms asks you to credit it in your App with the words **Powered by Crowded Kingdoms**. This is a request, not a requirement. The credit helps other developers find CK Spatial Fabric, and it's free to use whether or not your Organization pays. This page covers where the credit works best, the credit marks you can use, and how to add one to a web page or a game.

For logos, colors, and company facts, see the [press kit](https://crowdedkingdoms.com/press-kit.html).

## Where to put the credit

If you add the credit, put it where your players or other users see it as they use your App:

- The main menu
- A loading screen
- The screen during play, for example in a corner

It doesn't need to be on the first screen, interrupt play, or use a logo. If those places don't suit your App, the credits, an about screen, or a settings menu also work.

If your App has no screen or menu of its own, such as a headless agent world, you can put the credit on its website or store page.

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

## If you use the credit

Adding the credit is up to you. If you do, follow these guidelines:

- Write the credit word for word, or use a credit mark as supplied. Scale it proportionally; don't recolor, redraw, or rearrange it.
- Use the color versions on matching backgrounds, and the black or white version where only one color works.
- Leave clear space of at least a quarter of the credit's height on every side.
- On the web, link the credit to `https://crowdedkingdoms.com`.
- Keep Crowded Kingdoms names, the mark, and look-alikes out of your App's name, icon, domain, and store listing title. This applies whether or not you use the credit.
- The credit says your App runs on CK Spatial Fabric. Don't suggest that Crowded Kingdoms endorses, sponsors, or is responsible for your App.

Section 7 of the [SDK Developer Terms](https://crowdedkingdoms.com/sdk-terms.html) allows the use of Crowded Kingdoms names and marks that published brand guidelines permit. These guidelines permit the credit, used as this page describes.

## Brand files for everything else

For integrations, dashboards, and demos that use the Crowded Kingdoms look, the [press kit](https://crowdedkingdoms.com/press-kit.html) has the logos, color tokens ([CSS](https://crowdedkingdoms.com/press-kit/tokens/ck-tokens.css) and [JSON](https://crowdedkingdoms.com/press-kit/tokens/ck-tokens.json)), and type. The logo is set in Montserrat ExtraBold and text in Inter, both free from Google Fonts.
