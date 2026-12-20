const config = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "scope-enum": [
      2,
      "always",
      [
        "skill",
        "taste",
        "prompts",
        "setup",
        "evals",
        "docs",
        "tooling",
        "deps",
      ],
    ],
  },
};

export default config;
