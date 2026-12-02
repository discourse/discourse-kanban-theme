import { computed } from "@ember/object";
import { next } from "@ember/runloop";
import { service } from "@ember/service";
import getURL from "discourse/lib/get-url";
import { withPluginApi } from "discourse/lib/plugin-api";
import DiscourseKanbanControls from "../components/kanban/controls";
import DiscourseKanbanNav from "../components/kanban/nav";
import {
  boardDefaultView,
  displayConnector,
  isDefaultView,
} from "../lib/kanban-utilities";

const PLUGIN_ID = "kanban-board";

export default {
  name: "my-initializer",
  initialize() {
    withPluginApi((api) => {
      api.renderInOutlet("extra-nav-item", DiscourseKanbanNav);
      api.renderInOutlet("before-create-topic-button", DiscourseKanbanControls);

      if (api.getCurrentUser()?.admin) {
        const themeId = themePrefix("foo").match(
          /theme_translations\.(\d+)\.foo/
        )[1];
        const themeURL = getURL(`/admin/customize/themes/${themeId}`);
        const metaTopicUrl = "https://meta.discourse.org/t/418602";
        api.addGlobalNotice(
          `<b>Admin notice:</b> you're using the <em>discourse-kanban</em> theme component. Kanban functionality is now in the Discourse core Boards plugin. See <a href="${metaTopicUrl}">this Meta topic for a migration guide</a>. You should <a href="${themeURL}">remove this theme component</a>.`,
          "discourse-kanban-theme",
          {
            dismissable: true,
            level: "warn",
            dismissDuration: moment.duration("1", "hour"),
          }
        );
      }

      api.addDiscoveryQueryParam("board", {
        replace: true,
        refreshModel: true,
      });

      api.modifyClass(
        "component:navigation-item",
        (Superclass) =>
          class extends Superclass {
            @service kanbanManager;

            @computed(
              "content.filterMode",
              "filterMode",
              "kanbanManager.active"
            )
            get active() {
              if (this.kanbanManager?.active) {
                return false;
              }
              return super.active;
            }
          }
      );

      const routeToBoard = (transition, categorySlug) => {
        return (
          isDefaultView(transition) &&
          displayConnector(categorySlug) &&
          boardDefaultView(categorySlug)
        );
      };

      ["category", "categoryNone"].forEach(function (route) {
        api.modifyClass(`route:discovery.${route}`, {
          pluginId: PLUGIN_ID,
          router: service(),

          redirect(model, transition) {
            if (routeToBoard(transition, model.category.slug)) {
              // This redirect breaks the `new-topic` system, so we have to re-implement here
              let newTopicParams;
              if (window.location.pathname.includes("/new-topic")) {
                const params = new URLSearchParams(window.location.search);
                newTopicParams = [
                  params.title,
                  params.body,
                  model.category.id,
                  params.tags,
                ];
              }

              return this.router
                .transitionTo("discovery.latestCategory", model.category.id, {
                  queryParams: { board: "default" },
                })
                .finally(() => {
                  if (newTopicParams) {
                    next(() =>
                      this.send("createNewTopicViaParams", ...newTopicParams)
                    );
                  }
                });
            } else {
              return this._super(...arguments);
            }
          },
        });
      });
    });
  },
};
