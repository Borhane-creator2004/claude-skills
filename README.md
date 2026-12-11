# Cinematic Studio Website: a Claude Skill

A production-tested [Claude Agent Skill](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview) for building premium, film-led studio and agency websites: a Blender film hero, a logo preloader, scroll chapters that open into each other, live WebGL glass, and the fixes that keep it smooth on phones and inside Instagram/TikTok browsers.

**Live result: [outlineagency.site](https://outlineagency.site/).** The skill was written from that build. It records the process that worked, what was approved and rejected, the code that shipped, and the scripts used to measure performance. These are field notes from a finished site, not a generic prompt.

## What's inside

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
