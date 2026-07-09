// ESLint ayarlarını Next.js projesinin gerçek dosya düzenine göre özelleştiriyorum.
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // eslint-config-next'in varsayılan ignore listesini burada açıkça yönetiyorum.
  globalIgnores([
    // Next.js'in üretim ve build klasörlerini lint kapsamının dışında bırakıyorum.
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
