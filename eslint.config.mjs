import next from "eslint-config-next/core-web-vitals";
export default [
  ...next,
  {
    rules: {
      "@next/next/no-img-element": "off",
      "react/no-unescaped-entities": "off",
    },
  },
  { ignores: [".review/**", ".next/**", "reports/**"] },
];
