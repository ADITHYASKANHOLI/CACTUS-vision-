# CACTUS VISION handheld

The web viewer uses the included GLB and requires no runtime dependencies. Serve public/handheld over HTTP and open index.html. For Next.js, copy public/handheld and src/components/HandheldAd.tsx into your app, import HandheldAd and render <HandheldAd />. The included homepage already places it after ModelShowcase.

Use Front, Camera, Base, Spin or drag horizontally. Use arrow keys with the model focused. The three transparent WebP renders cover devices without WebGL.

The model is an advertising concept with estimated scale. Edit model.mjs to change the shape and materials. From the website root install dependencies with npm ci, then run the following from scripts/handheld.

    npm ci
    node model.mjs
    node poster.mjs

The poster generator uses sharp from the website's Next.js installation. The lightweight viewer reads this generator's static, batched GLB layout. Use a general glTF viewer for arbitrary re-exports.
