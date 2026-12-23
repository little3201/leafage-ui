<template>
  <q-splitter v-model="splitterModel" style="height: 400px">
    <template #before>
      <div class="q-pr-md">
        <q-tree
          :nodes="userStore.privileges"
          node-key="id"
          label-key="name"
          tick-strategy="leaf"
          :ticked="tickedKeys"
          :selected-color="'primary'"
          @update:ticked="onTickedChange"
        >
          <template #default-header="prop">
            <q-icon
              :name="pageIcon(prop.node.name)"
              size="sm"
              class="q-mr-sm"
            />
            <span>{{ $t(`page.${prop.node.name}`) }}</span>
          </template>
        </q-tree>
      </div>
    </template>

    <template #after>
      <div class="q-pl-md">
        <q-banner dense class="bg-transparent text-grey-7 q-mb-sm">
          <template #avatar>
            <q-icon name="sym_r_info" />
          </template>
          {{ $t("tips.authorizeHint") }}
        </q-banner>

        <q-list v-if="selectedNodes.length" separator>
          <q-expansion-item
            v-for="node in selectedNodes"
            :key="node.id!"
            dense
            :icon="pageIcon(node.name)"
            :label="$t(`page.${node.name}`)"
          >
            <template #header>
              <q-item-section avatar>
                <q-icon :name="pageIcon(node.name)" />
              </q-item-section>
              <q-item-section>
                <q-item-label>{{ $t(`page.${node.name}`) }}</q-item-label>
              </q-item-section>
              <q-item-section side @click.stop>
                <q-checkbox
                  dense
                  color="primary"
                  :model-value="isAllChecked(node)"
                  :indeterminate="isIndeterminate(node)"
                  :label="$t('label.all')"
                  @update:model-value="
                    (value: boolean | null) =>
                      handleCheckAll(node, value === true)
                  "
                />
              </q-item-section>
            </template>

            <q-list dense>
              <q-item
                v-for="action in node.meta.actions ?? []"
                :key="action"
                dense
              >
                <q-item-section avatar class="q-pr-none">
                  <q-icon :name="actionIcon(action)" size="sm" />
                </q-item-section>
                <q-item-section>
                  <q-checkbox
                    dense
                    color="primary"
                    :model-value="getActions(node.id!).includes(action)"
                    :label="$t(`action.${action}`)"
                    @update:model-value="
                      (value: boolean | null) =>
                        toggleAction(node.id!, action, value === true)
                    "
                  />
                </q-item-section>
              </q-item>
            </q-list>
          </q-expansion-item>
        </q-list>
      </div>
    </template>
  </q-splitter>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import type { PrivilegeActions, PrivilegeTreeNode } from "@/types";
import { useUserStore } from "@/stores/user";
import { actionIcon, pageIcon } from "@/utils";

const props = defineProps<{
  targetId: number | null;
  selected: PrivilegeActions[];
}>();

const userStore = useUserStore();
const splitterModel = ref(30);

const tickedKeys = ref<number[]>([]);
const selectedNodes = ref<PrivilegeTreeNode[]>([]);
const checkedAuthorities = ref<PrivilegeActions[]>([]);

watch(
  () => props.selected,
  newVal => {
    initSelected(newVal ?? []);
  },
  { immediate: true }
);

function initSelected(selected: PrivilegeActions[]) {
  if (!selected.length) {
    tickedKeys.value = [];
    selectedNodes.value = [];
    checkedAuthorities.value = [];
    return;
  }

  const leafNodes = selected
    .map(item => findNode(userStore.privileges, item.privilegeId))
    .filter((node): node is PrivilegeTreeNode => Boolean(node))
    .flatMap(node => getLeafNodes(node));

  const uniqueLeaves = Array.from(
    new Map(leafNodes.map(n => [n.id, n])).values()
  );

  selectedNodes.value = [...uniqueLeaves];

  checkedAuthorities.value = uniqueLeaves.map(leaf => {
    const original = selected.find(s => s.privilegeId === leaf.id);
    return {
      id: props.targetId!,
      privilegeId: leaf.id!,
      name: leaf.name,
      actions: original ? [...original.actions] : []
    };
  });

  tickedKeys.value = uniqueLeaves.map(n => n.id!);
}

function onTickedChange(keys: readonly number[]) {
  tickedKeys.value = [...keys];

  const existing = new Map(
    checkedAuthorities.value.map(item => [item.privilegeId, item])
  );

  selectedNodes.value = keys
    .map(id => findNode(userStore.privileges, id))
    .filter((node): node is PrivilegeTreeNode => Boolean(node));

  checkedAuthorities.value = selectedNodes.value.map(node => {
    const original = existing.get(node.id!);
    return (
      original ?? {
        id: props.targetId!,
        privilegeId: node.id!,
        name: node.name,
        actions: []
      }
    );
  });
}

function findNode(
  nodes: PrivilegeTreeNode[],
  id: number
): PrivilegeTreeNode | undefined {
  for (const node of nodes) {
    if (node.id === id) {
      return node;
    }

    if (node.children?.length) {
      const result = findNode(node.children, id);

      if (result) {
        return result;
      }
    }
  }
}

function getLeafNodes(node: PrivilegeTreeNode): PrivilegeTreeNode[] {
  if (!node.children?.length) {
    return [node];
  }

  return node.children.flatMap(child => getLeafNodes(child));
}

function getActions(nodeId: number) {
  return (
    checkedAuthorities.value.find(item => item.privilegeId === nodeId)
      ?.actions ?? []
  );
}

function updateActions(privilegeId: number, actions: string[]) {
  const authority = checkedAuthorities.value.find(
    item => item.privilegeId === privilegeId
  );

  if (authority) {
    authority.actions = [...actions];
  }
}

function toggleAction(privilegeId: number, action: string, checked: boolean) {
  const actions = getActions(privilegeId);
  if (checked) {
    if (!actions.includes(action)) {
      updateActions(privilegeId, [...actions, action]);
    }
  } else {
    updateActions(
      privilegeId,
      actions.filter(item => item !== action)
    );
  }
}

function isAllChecked(node: PrivilegeTreeNode) {
  const metaActions = node.meta.actions ?? [];
  const actions = getActions(node.id!);

  return (
    metaActions.length > 0 &&
    metaActions.every(action => actions.includes(action))
  );
}

function isIndeterminate(node: PrivilegeTreeNode) {
  const metaActions = node.meta.actions ?? [];
  const actions = getActions(node.id!);

  return (
    actions.length > 0 && !metaActions.every(action => actions.includes(action))
  );
}

function handleCheckAll(node: PrivilegeTreeNode, checked: boolean) {
  updateActions(node.id!, checked ? [...(node.meta.actions ?? [])] : []);
}

defineExpose({
  checkedAuthorities() {
    return checkedAuthorities.value;
  }
});
</script>
