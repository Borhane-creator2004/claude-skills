# Claude Skills for Cinematic Creative Work

Production-tested [Claude Agent Skills](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview) for premium creative work: cinematic websites, 3D/CGI and video production.

Each skill was written **after shipping a real client project**. It records the process that worked, what the client approved and rejected, the code that held up, and the scripts used to measure performance. These are field notes from finished work, not generic prompts.

## Skills

| Skill | What it does | Built from |
|---|---|---|
| **cinematic-studio-website** (this repo's root: [`SKILL.md`](SKILL.md)) | Build a dark, film-led, scroll-told studio/agency site: Blender film hero, logo preloader, chapters that open into each other, live WebGL reeded/liquid glass, phone and in-app-browser hardening, first-load speed, QA, and Next.js deploy to shared hosting (Hostinger). | The OUTLINE agency site ([outlineagency.site](https://outlineagency.site)) |
| **cinematic-car-cgi-blender** *(coming soon)* | Cinematic car CGI shots in Blender. | A car CGI production |

### Inside cinematic-studio-website

- [`SKILL.md`](SKILL.md): the eight-phase playbook and the principles that held up
- [`references/`](references): process and taste, architecture, motion system, film and glass, performance, phones and in-app browsers, QA, launch
- [`assets/components/`](assets/components): working React/TypeScript components from the live site (preloader, chapter system, reeded glass shader, ambient video, viewport, quality tiers)
- [`scripts/`](scripts): measurement tools (first load, phone scroll, GPU layers, accessibility audit) and build helpers (hero video encoding ladder, standalone Next.js bundle)

## Install

**Claude Code:**

```bash
git clone https://github.com/Borhane-creator2004/claude-skills.git ~/.claude/skills/cinematic-studio-website
```

**Claude apps (claude.ai / desktop):** click **Code → Download ZIP**, then upload the ZIP in the Skills section of Claude's settings.

**Claude API / Agent SDK:** upload the folder as a custom skill, following the [Agent Skills docs](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview).

Then just ask, for example: *"Build a cinematic one-page site for my production studio with a film hero and glass effects."* The skill triggers by itself.

## Contributing

Contributions are welcome, especially lessons from your own builds. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Author

**Borhan**: video editor, videographer and director, founder of OUTLINE.
Portfolio: [borhanportfolio.framer.website](https://borhanportfolio.framer.website)

## License

[MIT](LICENSE)
