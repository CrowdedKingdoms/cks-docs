Powered by Crowded Kingdoms: developer credit marks
https://docs.crowdedkingdoms.com/overview/brand

Choose a layout by where the credit goes. The height is the size to show it at on
screen. PNG file names give the pixel height; show the 2x and 4x files at the same
height on high-density screens.

  Signature     84 px   Menus and about screens
  Title card   160 px   Startup and loading screens
  Inline        36 px   Website and documentation footers
  Nameplate     68 px   Launchers and game artwork
  Cartridge     96 px   Retro games and mod menus

Color versions: on-dark and on-light. One-color versions: black and white.
The nameplate and cartridge have a solid face, so they can sit over artwork. The
other three have transparent backgrounds. All text in the SVGs is outlined.

Keep the aspect ratio. Leave clear space of at least a quarter of the credit's
height on every side. Don't recolor, redraw, or rearrange the files.

Web: put the folder next to your HTML and link the credit:
  <a href="https://crowdedkingdoms.com">
    <img src="signature/ck-signature-on-dark.svg" height="84"
         alt="Powered by Crowded Kingdoms">
  </a>

Game engines: import a PNG with its alpha channel as a UI texture, and keep the
image's aspect ratio. In Unreal, set the texture group to UI and Mip Gen Settings
to NoMipmaps.

Text works too: "Powered by Crowded Kingdoms". The credit is a request, not a
requirement. Where to put it, and how to use it, are on
https://docs.crowdedkingdoms.com/overview/brand.
