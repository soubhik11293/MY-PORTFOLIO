import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ADMIN_MODULES,
  findAdminModule,
  getImplementedModules,
  getModulesByGroup,
  getPlannedExtensions,
  isImplementedTab,
} from './registry.ts';

test('all admin module ids are unique', () => {
  const ids = ADMIN_MODULES.map((m) => m.id);
  const unique = new Set(ids);
  assert.equal(unique.size, ids.length, 'Expected every module ID in ADMIN_MODULES to be unique');
});

test('implemented modules and planned extensions are cleanly disjoint and non-empty', () => {
  const implemented = getImplementedModules();
  const planned = getPlannedExtensions();
  assert.ok(implemented.length >= 15, 'Expected at least 15 implemented modules');
  assert.ok(planned.length >= 6, 'Expected clearly tracked planned extensions');
  assert.equal(implemented.length + planned.length, ADMIN_MODULES.length);

  for (const mod of implemented) {
    assert.equal(isImplementedTab(mod.id), true);
  }
  for (const ext of planned) {
    assert.equal(isImplementedTab(ext.id), false);
  }
});

test('grouped navigation preserves ordering and contains core/content/appearance/system', () => {
  const groups = getModulesByGroup('implemented');
  assert.deepEqual(
    groups.map((g) => g.group),
    ['core', 'content', 'appearance', 'system'],
  );
  for (const g of groups) {
    assert.ok(g.items.length > 0);
    for (let i = 1; i < g.items.length; i++) {
      assert.ok(g.items[i].order >= g.items[i - 1].order);
    }
  }
});

test('findAdminModule resolves existing entries and returns undefined for unknown IDs', () => {
  const media = findAdminModule('media');
  assert.ok(media);
  assert.equal(media.status, 'implemented');
  assert.equal(findAdminModule('non_existent_module'), undefined);
});
