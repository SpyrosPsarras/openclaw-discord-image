import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const GUILD = "100000000000000001";
const CHANNEL = "100000000000000002";
const env = { DISCORD_GUILD_ID: GUILD, DISCORD_CHANNEL_ID: CHANNEL, DISCORD_BOT_TOKEN: "t", DISCORD_ROLE_ID: "r" };
// The placeholders epaflix uses in 2-k3s/35.discord/{media,windmill}/openclaw.json.
const template = JSON.stringify({
  token: "${DISCORD_BOT_TOKEN}",
  guilds: { __DISCORD_GUILD_ID__: { channels: { __DISCORD_CHANNEL_ID__: { roles: ["${DISCORD_ROLE_ID}"] } } } },
});

function render(config, variables) {
  const work = mkdtempSync(join(tmpdir(), "render-"));
  mkdirSync(join(work, "config"));
  writeFileSync(join(work, "config/openclaw.json"), config);
  writeFileSync(join(work, "config/AGENTS.md"), "agent rules");
  const run = spawnSync(process.execPath, [join(import.meta.dirname, "render.mjs"), join(work, "config"), join(work, "state")],
    { env: { PATH: process.env.PATH, ...variables }, encoding: "utf8" });
  const read = (name) => (existsSync(join(work, name)) ? readFileSync(join(work, name), "utf8") : null);
  return { status: run.status, stderr: run.stderr, rendered: read("state/openclaw.json"), agents: read("state/workspace/AGENTS.md") };
}

test("fills the IDs, leaves secrets as references and copies AGENTS.md", () => {
  const { status, stderr, rendered, agents } = render(template, env);
  assert.equal(status, 0, stderr);
  assert.deepEqual(Object.keys(JSON.parse(rendered).guilds[GUILD].channels), [CHANNEL]);
  assert.ok(rendered.includes("${DISCORD_BOT_TOKEN}"));
  assert.equal(agents, "agent rules");
});

for (const [name, config, variables, error] of [
  ["an empty ID", template, { ...env, DISCORD_CHANNEL_ID: "" }, /DISCORD_CHANNEL_ID/],
  ["an empty secret", template, { ...env, DISCORD_ROLE_ID: "" }, /DISCORD_ROLE_ID/],
  ["an ID that is not a number", template, { ...env, DISCORD_GUILD_ID: '1", "x": "' }, /DISCORD_GUILD_ID/],
  ["a leftover placeholder", '{"a": "__DISCORD_GUILD_ID__", "b": "__OTHER__"}', env, /__OTHER__/],
]) {
  test(`writes nothing for ${name}`, () => {
    const { status, stderr, rendered } = render(config, variables);
    assert.notEqual(status, 0);
    assert.match(stderr, error);
    assert.equal(rendered, null);
  });
}
