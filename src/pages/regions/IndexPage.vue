<template>
  <q-page padding>
    <q-dialog v-model="visible" persistent>
      <q-card style="min-width: 25em">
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
              v-model="form.name"
              :label="$t('label.name')"
              lazy-rules
              :rules="[
                val => (val && val.length > 0) || $t('placeholder.inputText')
              ]"
            />

            <q-input
              outlined
              dense
              v-model="form.postalCode"
              :label="$t('label.postalCode')"
              lazy-rules
              :rules="[
                val => (val && val.length > 0) || $t('placeholder.inputText')
              ]"
            />

            <q-input
              outlined
              dense
              v-model="form.areaCode"
              :label="$t('label.areaCode')"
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

    <div class="row q-gutter-md">
      <div class="col-2">
        <q-card flat>
          <q-card-section>
            <q-tree
              :nodes="treeDatas"
              node-key="id"
              label-key="name"
              v-model:selected="treeSelected"
              @update:selected="refresh()"
              @lazy-load="onLazyLoad"
            />
          </q-card-section>
        </q-card>
      </div>
      <div class="col">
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
              v-model="filter.name!.value"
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
            <q-btn
              v-if="hasAction($route.name, 'import')"
              title="import"
              round
              padding="xs"
              flat
              color="primary"
              class="q-mx-sm"
              :disable="loading"
              :icon="actionIcon('import')"
              @click="importRow"
            />
            <q-btn
              v-if="hasAction($route.name, 'export')"
              title="export"
              round
              padding="xs"
              flat
              color="primary"
              :icon="actionIcon('export')"
              @click="exportTable(columns, rows)"
            />
          </template>

          <template v-slot:header="props">
            <q-tr :props="props">
              <q-th auto-width>
                <q-checkbox dense color="primary" v-model="props.selected" />
              </q-th>
              <q-th v-for="col in props.cols" :key="col.name" :props="props">
                {{ $t(`label.${col.label}`) }}
              </q-th>
            </q-tr>
          </template>

          <template v-slot:body="props">
            <q-tr :props="props">
              <q-td auto-width>
                <q-checkbox dense color="primary" v-model="props.selected" />
              </q-td>
              <q-td v-for="col in props.cols" :key="col.name">
                <div v-if="col.name === 'id'" class="text-center">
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
                    @click="removeRow(props.row.id, props.row.name)"
                    class="q-mx-sm"
                  />
                  <q-btn
                    v-if="
                      props.row.enabled && hasAction($route.name, 'disable')
                    "
                    title="disable"
                    padding="xs"
                    flat
                    round
                    color="warning"
                    :icon="actionIcon('disable')"
                    @click="disableRow(props.row.id)"
                  />
                  <q-btn
                    v-else-if="hasAction($route.name, 'enable')"
                    title="enable"
                    padding="xs"
                    flat
                    round
                    color="positive"
                    :icon="actionIcon('enable')"
                    @click="enableRow(props.row.id)"
                  />
                </div>
                <div v-else-if="col.name === 'enabled'" class="text-center">
                  <q-badge
                    :color="props.row.enabled ? 'positive' : 'negative'"
                    rounded
                    class="q-mr-xs"
                  />
                  {{ props.row.enabled ? $t("label.yes") : $t("label.no") }}
                </div>
                <span v-else>{{ col.value }}</span>
              </q-td>
            </q-tr>
          </template>
        </q-table>
      </div>
    </div>

    <!-- import -->
    <q-dialog v-model="importVisible" persistent>
      <q-card>
        <q-card-section class="flex items-center q-pb-none">
          <div class="text-h6">{{ $t("action.import") }}</div>
          <q-space />
          <q-btn :icon="actionIcon('cancel')" flat round dense v-close-popup />
        </q-card-section>

        <q-card-section>
          <q-uploader
            flat
            bordered
            :headers="[
              {
                name: 'Authorization',
                value: `Bearer ${userStore.accessToken}`
              }
            ]"
            :factory="onUpload"
            @uploaded="onUploaded"
            accept=".csv,.xls,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
          />
        </q-card-section>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import {
  createRegion,
  enableRegion,
  disableRegion,
  importRegions,
  modifyRegion,
  removeRegion,
  retrieveRegions,
  retrieveRegionSubset
} from "@/api/regions";
import { useUserStore } from "@/stores/user";
import type { Filter, Pagination, Region, TreeNode } from "@/types";
import { exportTable, actionIcon, hasAction } from "@/utils";
import type { QTable, QTableColumn, QTableProps } from "quasar";
import { Dialog, Notify } from "quasar";
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";

const { t } = useI18n();
const userStore = useUserStore();

const visible = ref<boolean>(false);
const importVisible = ref<boolean>(false);

const treeSelected = ref("");
const treeDatas = ref<Array<TreeNode>>([]);

const tableRef = ref<QTable>();
const rows = ref<Array<Region>>([]);
const filter = reactive<Filter<Region>>({
  superiorId: { op: "eq", value: null },
  name: { op: "like", value: undefined }
});
const loading = ref<boolean>(false);

const initialValues: Region = {
  id: null,
  name: "",
  superiorId: null
};
const form = ref<Region>({ ...initialValues });

const pagination = ref({
  sortBy: "",
  descending: false,
  page: 1,
  rowsPerPage: 7,
  rowsNumber: 0
});

const selected = ref([]);

const columns: QTableColumn<Region>[] = [
  { name: "name", label: "name", align: "left", field: "name", sortable: true },
  {
    name: "postalCode",
    label: "postalCode",
    align: "left",
    field: "postalCode",
    sortable: true
  },
  {
    name: "areaCode",
    label: "areaCode",
    align: "left",
    field: "areaCode",
    sortable: true
  },
  { name: "enabled", label: "enabled", align: "center", field: "enabled" },
  { name: "id", label: "actions", align: "center", field: "id" }
];

onMounted(async () => {
  refresh();

  try {
    const res = await retrieveRegionSubset(null);
    treeDatas.value = res.data.map((item: Region) => ({
      id: item.id!,
      name: item.name,
      lazy: (item.count ?? 0) > 0
    }));
  } catch {
    treeDatas.value = [];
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
  const params: Pagination = { page, size: rowsPerPage };
  if (sortBy) {
    params.sortBy = sortBy;
    params.descending = descending;
  }

  filter.superiorId!.value = treeSelected.value
    ? Number(treeSelected.value)
    : null;
  try {
    const res = await retrieveRegions(params, filter);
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

/**
 * lazy load children nodes
 * @param node current node
 * @param key node key, which is the id of region in this case
 */
async function onLazyLoad({
  node,
  key,
  done
}: {
  node: TreeNode;
  key: string;
  done: (children?: readonly TreeNode[]) => void;
}) {
  if (!key) {
    done([]);
    return;
  }

  if (node.id) {
    const res = await retrieveRegionSubset(node.id);
    done(
      res.data.map((item: Region) => ({
        id: item.id!,
        name: item.name,
        lazy: (item.count ?? 0) > 0
      }))
    );
    refresh();
  }
}

function importRow() {
  importVisible.value = true;
}

function refresh() {
  tableRef.value?.requestServerInteraction();
}

async function enableRow(id: number) {
  try {
    await enableRegion(id);
    refresh();
    Notify.create({
      message: t("message.success", { action: t("action.enable") }),
      type: "positive"
    });
  } catch {
    Notify.create({
      message: t("message.error", { action: t("action.enable") }),
      type: "negative"
    });
  }
}

async function disableRow(id: number) {
  try {
    await disableRegion(id);
    refresh();
    Notify.create({
      message: t("message.success", { action: t("action.disable") }),
      type: "positive"
    });
  } catch {
    Notify.create({
      message: t("message.error", { action: t("action.disable") }),
      type: "negative"
    });
  }
}

function saveRow(row?: Region) {
  form.value = row ? { ...row } : { ...initialValues };

  visible.value = true;
}

function removeRow(id: number, name: string) {
  Dialog.create({
    title: t("action.remove"),
    message: t("tips.removeWarning", { module: t("page.regions"), data: name }),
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
      await removeRegion(id);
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

async function onSubmit() {
  try {
    if (form.value.id) {
      await modifyRegion(form.value.id, form.value);
    } else {
      // create region, set superiorId to null if treeSelected is empty
      form.value.superiorId = treeSelected.value
        ? Number(treeSelected.value)
        : null;
      await createRegion(form.value);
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

function onUploaded() {
  importVisible.value = false;
  refresh();
  Notify.create({
    message: t("message.success", { action: t("action.import") }),
    type: "positive"
  });
}

async function onUpload(files: readonly File[]) {
  if (!files || files.length === 0 || !files[0]) {
    throw new Error("No file provided");
  }
  try {
    const res = await importRegions(files[0]);
    return res.data;
  } catch {
    Notify.create({
      message: t("message.error", { action: t("action.import") }),
      type: "negative"
    });
  }
}
</script>
