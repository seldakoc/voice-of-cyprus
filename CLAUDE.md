# Claude Code Instructions

## Deployment objective

Deploy this project publicly with **zero monetary cost**. Read
`DEPLOYMENT.md` before taking any deployment action.

## Non-negotiable billing rules

- Do not create, enable, recommend, or switch to any paid resource.
- Do not use a service that requires a credit/debit card for this deployment.
- Do not start a paid trial or a trial that can automatically become paid.
- Do not enable usage-based billing, automatic upgrades, paid add-ons, paid
  databases, paid domains, paid GPUs, or paid Ollama hosting.
- Do not rely on an existing payment method. Never create a resource capable of
  charging it.
- Verify the provider's current pricing and selected plan before deployment.
  Continue only when the displayed cost is explicitly zero.
- If a free quota is exhausted, the service must stop or sleep instead of
  charging money.
- Never make purchases or accept billing terms on the user's behalf.

## Preferred deployment

Use a card-free static hosting free tier connected to the GitHub repository:

```text
Build command: npm ci && npm run build
Output directory: dist
Node version: 20
```

The static site is the required fallback. It works without the Express/Ollama
backend; AI features will show as offline.

Do not solve missing AI support by provisioning a paid server or GPU. Only
deploy the full Node/Ollama stack if it is genuinely card-free and guaranteed
not to generate charges. Otherwise deploy the static build.

Before performing an action that requires account authorization, publishing,
or accepting platform terms, ask the user for approval. After deployment,
report the public URL, selected free plan, and confirmation that no billable
resource or automatic upgrade was enabled.
