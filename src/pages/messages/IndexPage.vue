<template>
  <q-page padding>
    <q-dialog v-model="visible" persistent>
      <q-card style="min-width: 34em">
        <q-form @submit="onSubmit">
          <q-card-section>
            <div class="text-h6">{{
              form.id ? $t("action.modify") : $t("action.create")
            }}</div>
          </q-card-section>

          <q-card-section>
            <q-input
              outlined
              dense
              v-model="form.title"
              :label="$t('label.title')"
              lazy-rules
              :rules="[
                val => (val && val.length > 0) || $t('placeholder.inputText')
              ]"
            />

            <div class="row q-col-gutter-x-md">
              <q-select
                outlined
                dense
                options-dense
                v-model="form.type"
                :options="typeOptions"
                option-value="name"
                option-label="name"
                emit-value
                map-options
                :label="$t('label.type')"
                class="col-6"
                lazy-rules
                :rules="[
                  val => (val && val.length > 0) || $t('placeholder.selectText')
                ]"
              />
              <q-select
                outlined
                dense
                options-dense
                v-model="form.scope"
                :options="scopeOptions"
                emit-value
                :disable="!!form.id"
                :label="$t('label.scope')"
                class="col-6"
                lazy-rules
                :rules="[
                  val => (val && val.length > 0) || $t('placeholder.selectText')
                ]"
                @update:model-value="onScopeChange"
              />
            </div>

            <q-select
              outlined
              dense
              options-dense
              multiple
              use-chips
              v-model="form.targets"
              :options="targetOptions"
              option-value="value"
              option-label="label"
              emit-value
              map-options
              :use-input="form.scope === 'USER' || form.scope === 'ROLE'"
              :disable="form.scope === 'ALL'"
              :label="$t('label.targets')"
              :rules="[
                val =>
                  form.scope === 'ALL' ||
                  (val && val.length > 0) ||
                  $t('placeholder.selectText')
              ]"
              @filter="onFilterTargets"
            />

            <q-input
              outlined
              dense
              v-model="form.body"
              type="textarea"
              :label="$t('label.body')"
              lazy-rules
              :rules="[
                val => (val && val.length > 0) || $t('placeholder.inputText')
              ]"
            />
          </q-card-section>

          <q-card-actions align="right">
            <q-btn
              title="cancel"
              type="reset"
              unelevated
              :label="$t('action.cancel')"
              v-close-popup
            />
            <q-btn
              title="submit"
              type="submit"
              flat
              :label="$t('action.submit')"
              color="primary"
            />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>

    <q-table
      ref="tableRef"
      flat
      selection="multiple"
      v-model:selected="selected"
      :rows="rows"
      :columns="columns"
      row-key="id"
      v-model:pagination="pagination"
      :loading="loading"
      binary-state-sort
      @request="onRequest"
      class="full-width"
    >
      <template v-slot:top-left>
        <q-input
          dense
          debounce="300"
          filled
          v-model="filter.title!.value"
          clearable
          style="max-width: 200px"
          placeholder="Search"
        >
          <template v-slot:prepend>
            <q-icon :name="actionIcon('search')" />
          </template>
        </q-input>
        <q-btn
          title="refresh"
          round
          padding="xs"
          flat
          color="primary"
          class="q-ml-sm"
          :disable="loading"
          :icon="actionIcon('refresh')"
          @click="refresh"
        />
      </template>
      <template v-slot:top-right>
        <q-btn
          v-if="hasAction($route.name, 'create')"
          title="create"
          round
          padding="xs"
          color="primary"
          class="q-ml-sm"
          :disable="loading"
          :icon="actionIcon('create')"
          @click="saveRow()"
        />
      </template>

      <template v-slot:header="props">
        <q-tr :props="props">
          <q-th auto-width>
            <q-checkbox dense color="primary" v-model="props.selected" />
          </q-th>
          <q-th v-for="col in props.cols" :key="col.name" :props="props">
            <span v-if="col.label === 'body'">{{
              $t("label.request.body")
            }}</span>
            <span v-else>{{ $t(`label.${col.label}`) }}</span>
          </q-th>
        </q-tr>
      </template>

      <template v-slot:body-cell-title="props">
        <q-td :props="props">
          <q-btn
            :title="props.row.title"
            flat
            no-caps
            padding="none"
            color="primary"
            @click="showRow(props.row)"
          >
            {{ props.row.title }}
          </q-btn>
        </q-td>
      </template>
      <template v-slot:body-cell-type="props">
        <q-td :props="props">
          <q-chip square size="sm" color="primary" text-color="white">
            {{ props.row.type }}
          </q-chip>
        </q-td>
      </template>
      <template v-slot:body-cell-scope="props">
        <q-td :props="props">
          <q-badge
            :color="messageScopeTypes[props.row.scope]"
            rounded
            class="q-mr-xs"
          />
          {{ props.row.scope }}
        </q-td>
      </template>
      <template v-slot:body-cell-targets="props">
        <q-td :props="props">
          <q-chip
            outline
            v-for="(item, index) in visibleArray<MessageTarget>(
              props.row.targets,
              3
            )"
            :key="index"
            :label="item.name"
            :color="messageScopeTypes[props.row.scope]"
            text-color="white"
            class="q-mr-sm"
            size="sm"
          />
          <template v-if="props.row.targets && props.row.targets.length > 3">
            <q-chip
              outline
              color="primary"
              text-color="white"
              class="q-mr-sm"
              size="sm"
            >
              + {{ props.row.targets.length - 3 }}
              <q-tooltip>
                <q-chip
                  outline
                  v-for="(item, index) in props.row.targets.slice(3)"
                  :key="index"
                  :label="item.name"
                  :color="messageScopeTypes[props.row.scope]"
                  text-color="white"
                  class="q-mr-sm"
                  size="sm"
                />
              </q-tooltip>
            </q-chip>
          </template>
        </q-td>
      </template>
      <template v-slot:body-cell-status="props">
        <q-td :props="props">
          <q-chip
            size="sm"
            :color="messageStatus[props.row.status]"
            text-color="white"
          >
            {{ props.row.status }}
          </q-chip>
        </q-td>
      </template>
      <template v-slot:body-cell-publishedAt="props">
        <q-td :props="props">
          {{
            props.row.publishedAt
              ? date.formatDate(props.row.publishedAt, "YYYY-MM-DD HH:mm")
              : "-"
          }}
        </q-td>
      </template>
      <template v-slot:body-cell-id="props">
        <q-td :props="props">
          <q-btn
            v-if="hasAction($route.name, 'modify')"
            title="modify"
            padding="xs"
            flat
            round
            color="primary"
            :icon="actionIcon('modify')"
            @click="saveRow(props.row)"
          />
          <q-btn
            v-if="hasAction($route.name, 'remove')"
            title="remove"
            padding="xs"
            flat
            round
            color="negative"
            :icon="actionIcon('remove')"
            @click="removeRow(props.row.id, props.row.title)"
          />
        </q-td>
      </template>
    </q-table>
  </q-page>
</template>

<script setup lang="ts">
import {
  createMessage,
  modifyMessage,
  removeMessage,
  retrieveMessages
} from "@/api/messages";
import { retrieveDictionarySubset } from "@/api/dictionaries";
import { retrieveGroupTree } from "@/api/system/groups";
import { retrieveRoles } from "@/api/system/roles";
import { retrieveUsers } from "@/api/system/users";
import type {
  Dictionary,
  Filter,
  Message,
  MessageTarget,
  Pagination,
  Role,
  TreeNode,
  User
} from "@/types";
import { DICT_KEY, messageStatus, messageScopeTypes } from "@/constants";
import { actionIcon, hasAction, visibleArray } from "@/utils";
import type { QTable, QTableColumn, QTableProps } from "quasar";
import { Dialog, Notify, date } from "quasar";
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";

const { t } = useI18n();
const visible = ref<boolean>(false);

const tableRef = ref<QTable>();
const rows = ref<Array<Message>>([]);
const filter = reactive<Filter<Message>>({
  title: { op: "eq", value: undefined }
});
const loading = ref<boolean>(false);

const typeOptions = ref<Array<Dictionary>>([]);
const targetOptions = ref<Array<{ label: string; value: number }>>([]);
const groupOptions = ref<Array<{ label: string; value: number }>>([]);
const scopeOptions = Object.keys(messageScopeTypes);

const initialValues: Message = {
  id: null,
  title: "",
  body: "",
  scope: "ALL",
  type: null,
  targets: []
};
const form = ref<Message>({ ...initialValues });

const pagination = ref({
  sortBy: "",
  descending: true,
  page: 1,
  rowsPerPage: 7,
  rowsNumber: 0
});

const selected = ref([]);

const columns: QTableColumn<Message>[] = [
  { name: "title", label: "title", align: "left", field: "title" },
  { name: "type", label: "type", align: "left", field: "type" },
  { name: "scope", label: "scope", align: "left", field: "scope" },
  { name: "targets", label: "targets", align: "left", field: "targets" },
  { name: "status", label: "status", align: "center", field: "status" },
  {
    name: "publishedAt",
    label: "publishedAt",
    align: "center",
    field: "publishedAt"
  },
  { name: "id", label: "actions", align: "center", field: "id" }
];

onMounted(async () => {
  tableRef.value?.requestServerInteraction();

  try {
    const res = await retrieveDictionarySubset(DICT_KEY.MESSAGE_TYPE ?? 700);
    typeOptions.value = res.data;
  } catch {
    typeOptions.value = [];
  }
});

/**
 * 查询列表
 */
async function onRequest(
  props: Parameters<NonNullable<QTableProps["onRequest"]>>[0]
) {
  loading.value = true;

  const { page, rowsPerPage, sortBy, descending } = props.pagination;
  const params: Pagination = { page, size: rowsPerPage, descending };
  if (sortBy) {
    params.sortBy = sortBy;
    params.descending = descending;
  }

  try {
    const res = await retrieveMessages(params, filter);
    pagination.value.page = page;
    pagination.value.rowsPerPage = rowsPerPage;
    pagination.value.sortBy = sortBy;
    pagination.value.descending = descending;

    rows.value = res.data.content;
    pagination.value.rowsNumber = res.data.page.totalElements;
  } catch {
    rows.value = [];
    pagination.value.rowsNumber = 0;
  } finally {
    loading.value = false;
  }
}

function refresh() {
  tableRef.value?.requestServerInteraction();
}

function showRow(row: Message) {
  saveRow(row);
}

function saveRow(row?: Message) {
  if (row) {
    const targetIds = row.targets
      ? row.targets.map(target =>
          typeof target === "number" ? target : target.id
        )
      : [];
    form.value = { ...row, targets: targetIds };
  } else {
    form.value = { ...initialValues, targets: [] };
  }

  searchTargets("");
  visible.value = true;
}

function flattenTree(nodes: Array<TreeNode>): Array<{
  label: string;
  value: number;
}> {
  const result: Array<{ label: string; value: number }> = [];
  nodes.forEach(node => {
    if (node.id) {
      result.push({ label: node.name, value: Number(node.id) });
    }
    if (node.children && node.children.length > 0) {
      result.push(...flattenTree(node.children));
    }
  });
  return result;
}

async function searchTargets(value: string) {
  switch (form.value.scope) {
    case "USER":
      try {
        const filter: Filter<User> = {
          fullName: { op: "like", value },
          enabled: { op: "eq", value: true }
        };
        const res = await retrieveUsers({ page: 1, size: 10 }, filter);
        targetOptions.value = res.data.content.map((row: User) => ({
          label: row.fullName,
          value: row.id!
        }));
      } catch {
        targetOptions.value = [];
      }
      break;

    case "GROUP":
      try {
        if (groupOptions.value.length === 0) {
          const res = await retrieveGroupTree();
          groupOptions.value = flattenTree(res.data);
        }
        targetOptions.value = value
          ? groupOptions.value.filter(item =>
              item.label.toLowerCase().includes(value.toLowerCase())
            )
          : groupOptions.value;
      } catch {
        targetOptions.value = [];
      }
      break;

    case "ROLE":
      try {
        const filter: Filter<Role> = {
          name: { op: "like", value },
          enabled: { op: "eq", value: true }
        };
        const res = await retrieveRoles({ page: 1, size: 10 }, filter);
        targetOptions.value = res.data.content.map((row: Role) => ({
          label: row.name,
          value: row.id!
        }));
      } catch {
        targetOptions.value = [];
      }
      break;

    default:
      targetOptions.value = [];
  }
}

async function onFilterTargets(
  value: string,
  update: (fn: () => void) => void
) {
  await searchTargets(value);
  update(() => {});
}

function onScopeChange(value: string) {
  form.value.targets = [];
  if (value !== "ALL") {
    searchTargets("");
  }
}

async function onSubmit() {
  try {
    if (form.value.id) {
      await modifyMessage(form.value.id, form.value);
    } else {
      await createMessage(form.value);
    }
    visible.value = false;
    Notify.create({
      message: t("message.success", {
        action: form.value.id ? t("action.modify") : t("action.create")
      }),
      type: "positive"
    });
    refresh();
  } catch {
    Notify.create({
      message: t("message.error", {
        action: form.value.id ? t("action.modify") : t("action.create")
      }),
      type: "negative"
    });
  }
}

function removeRow(id: number, title: string) {
  Dialog.create({
    title: t("action.remove"),
    message: t("tips.removeWarning", {
      title: t("page.messages"),
      data: title
    }),
    html: true,
    cancel: {
      label: t("action.cancel"),
      flat: true,
      color: "primary"
    },
    ok: {
      label: t("tips.removeButtonText"),
      flat: true,
      color: "negative"
    },
    persistent: true
  }).onOk(async () => {
    if (id === null) {
      return;
    }

    try {
      await removeMessage(id);
      refresh();
      Notify.create({
        message: t("message.success", { action: t("action.remove") }),
        type: "positive"
      });
    } catch {
      Notify.create({
        message: t("message.error", { action: t("action.remove") }),
        type: "negative"
      });
    }
  });
}
</script>
