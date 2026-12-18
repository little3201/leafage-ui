import { retrievePrivilegeTree } from "@/api/system/privileges";
import type { PrivilegeTreeNode } from "@/types";
import { useUserStore } from "@/stores/user";
import type { RouteRecordRaw } from "vue-router";
import { signIn } from "@/api/authentication";
import { fetchMe } from "@/api/system/users";
import { createRouter, createWebHistory } from "vue-router";
import { routes } from "./routes";
import Cookies from "js-cookie";

// Lazy load layout
const BlankLayout = () => import("@/layouts/BlankLayout.vue");

const modules = import.meta.glob("../pages/**/*.{vue,tsx}");

// Create router instance
const router = createRouter({
  history: createWebHistory(),
  routes: routes,
  scrollBehavior: () => ({ left: 0, top: 0 })
});

router.beforeEach(async to => {
  if (to.path === "/login") {
    return true;
  }

  const userStore = useUserStore();

  // 加载用户信息
  if (!userStore.user) {
    try {
      const res = await fetchMe();
      if (res?.data) {
        userStore.setUser(res.data);
      }
    } catch {
      userStore.$reset();
      signIn();
      return false;
    }
  }

  // 加载权限信息
  if (!userStore.privileges.length) {
    try {
      const res = await retrievePrivilegeTree();
      if (res?.data) {
        userStore.setPrivileges(res.data);
      }
    } catch {
      userStore.$reset();
      signIn();
      return false;
    }
  }

  // 动态注册路由
  if (!userStore.routesAdded) {
    const asyncRoutes = generateRoutes(userStore.privileges);

    asyncRoutes.forEach(route => {
      router.addRoute("home", route);
    });

    userStore.setRoutesAdded(true);

    return to.fullPath;
  }

  return true;
});

router.afterEach(to => {
  const pageInfo = {
    path: to.path,
    query: to.fullPath.includes("?")
      ? to.fullPath.substring(to.fullPath.indexOf("?"))
      : "",
    name: to.name,
    params: to.params,
    meta: to.meta
  };

  Cookies.set("current_page", JSON.stringify(pageInfo), {
    sameSite: "Lax"
  });
});

/**
 * Generate routes dynamically based on user privileges
 * @param {PrivilegeTreeNode[]} routes - Array of privilege tree nodes
 * @returns {RouteRecordRaw[]} - Array of route records
 */
export const generateRoutes = (
  routes: PrivilegeTreeNode[]
): RouteRecordRaw[] => {
  const res: RouteRecordRaw[] = [];
  for (const route of routes) {
    const item: RouteRecordRaw = {
      path: route.meta.path ? route.meta.path : "",
      name: route.name,
      redirect: route.meta.redirect as string,
      component: null,
      children: []
    };
    if (route.meta.component) {
      const comModule =
        modules[`../pages/${route.meta.component}/IndexPage.vue`];
      const component = route.meta.component;
      if (comModule) {
        item.component = comModule;
      } else if (component.includes("#")) {
        item.component = BlankLayout;
      }
    }
    if (route.children) {
      item.children = generateRoutes(route.children);
    }
    res.push(item);
  }
  return res;
};

export default router;
