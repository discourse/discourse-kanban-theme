import { visit } from "@ember/test-helpers";
import { test } from "qunit";
import { acceptance } from "discourse/tests/helpers/qunit-helpers";

acceptance("Kanban | Deprecation notice | Moderator", function (needs) {
  needs.user({ admin: false, moderator: true });

  test("does not show the admin notice", async function (assert) {
    await visit("/");

    assert.dom("#global-notice-discourse-kanban-theme").doesNotExist();
  });
});
