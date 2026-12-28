import assert from 'node:assert/strict';
import test from 'node:test';
import { buildRestoreSql } from './restore-sql.mjs';

function tables() {
  return {
    assets: [],
    asset_files: [],
    asset_requests: [],
    reports: [],
    collections: [],
    collection_items: [],
    profiles: [],
    submissions: [],
    submission_files: [],
    site_settings: [],
    search_misses: [],
    upload_log: [],
  };
}

test('restore SQL preserves identity values and keeps uploads closed', () => {
  const rows = tables();
  rows.assets = [{ id: 17, title: "Ravi's model" }];
  rows.site_settings = [{
    id: true, contact_name: 'Owner', contact_email: 'owner@example.test',
    analytics_token: '', uploads_open: true,
  }];
  const sql = buildRestoreSql(rows, [{ email: 'owner@example.test', role: 'owner' }]);

  assert.match(sql, /insert into public\.assets overriding system value/);
  assert.match(sql, /Ravi''s model/);
  assert.match(sql, /analytics_token, false/);
  assert.match(sql, /uploads_open = false/);
});

test('restore SQL requires and remaps users by email', () => {
  const rows = tables();
  rows.profiles = [{ email: 'creator@example.test', display_name: 'Creator' }];
  rows.submissions = [{ email: 'creator@example.test', id: 8, title: 'Submission' }];
  rows.upload_log = [{ email: 'creator@example.test', created_at: '2026-01-01T00:00:00Z' }];
  const sql = buildRestoreSql(rows, [{ email: 'owner@example.test', role: 'owner' }]);

  assert.match(sql, /Create all backup email accounts under Authentication/);
  assert.match(sql, /join auth\.users u on lower\(u\.email\) = lower\(item\.value->>'email'\)/);
  assert.match(sql, /insert into public\.submissions overriding system value/);
  assert.match(sql, /insert into public\.admins \(user_id, role\)/);
});
