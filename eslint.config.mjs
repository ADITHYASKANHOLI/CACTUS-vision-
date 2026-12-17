import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "@next/next/no-img-element": "off",
    },
  },
  {
    files: [
      "src/components/SpecularButton.jsx",
      "src/components/GooeyNav.jsx",
      "src/components/DecryptedText.jsx",
      "src/components/ScrollReveal.jsx",
      "src/components/CountUp.jsx",
      "src/components/PixelTransition.jsx",
      "src/components/SpotlightCard.jsx",
      "src/components/LogoLoop.jsx",
      "src/components/TargetCursor.jsx",
      "src/components/StaggeredMenu.jsx",
      "src/components/MetallicPaint.jsx",
      "src/components/MagicBento.jsx",
      "src/components/SplitText.jsx",
      "src/components/ScrollFloat.jsx",
    ],
    rules: {
      "react-hooks/refs": "off",
      "react-hooks/set-state-in-effect": "off",
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
