<template>
  <q-page padding>
    <q-dialog v-model="visible" persistent>
      <q-card>
        <q-card-section class="flex items-center q-pb-none">
          <div class="text-h6">{{ $t("page.auditLogs") }}</div>
          <q-space />
          <q-btn :icon="actionIcon('cancel')" flat round dense v-close-popup />
        </q-card-section>

        <q-card-section>
          <div class="row q-gutter-md">
            <p
              ><strong>{{ $t("label.module") }}</strong>
              {{ row.module }}
            </p>
            <p
              ><strong>{{ $t("label.actions") }}</strong
              >{{ row.action }}</p
            >
            <p>
              <strong>{{ $t("label.status") }}</strong>
              <q-chip
                size="sm"
                :color="row.status === 'SUCCEED' ? 'positive' : 'negative'"
                text-color="white"
              >
                {{ row.status }}
              </q-chip>
            </p>
          </div>

          <div class="q-gutter-md">
            <p
              ><strong>{{ $t("label.oldValue") }}</strong>
              {{ row.oldValue }}
            </p>
            <p
              ><strong>{{ $t("label.newValue") }}</strong>
              {{ row.newValue }}
            </p>
          </div>

          <div class="row q-gutter-md">
            <p
              ><strong>{{ $t("label.ip") }}</strong>
              {{ row.ip }}
            </p>
            <p
              ><strong>{{ $t("label.duration") }}</strong>
              {{ row.duration ? formatDuration(row.duration) : "" }}
            </p>
          </div>
        </q-card-section>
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
          v-model="filter.module!.value"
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

      <template v-slot:body-cell-module="props">
        <q-td :props="props">
          <q-btn
            :title="props.row.module"
            flat
            rounded
            no-caps
            color="primary"
            @click="showRow(props.row.id)"
          >
            {{ props.row.module }}
          </q-btn>
        </q-td>
      </template>

      <template v-slot:body-cell-actions="props">
        <q-td :props="props">
          <q-badge
            :color="actionTypes[props.row.action]"
            rounded
            class="q-mr-sm"
          />
          {{ props.row.action }}
        </q-td>
      </template>
      <template v-slot:body-cell-status="props">
        <q-td :props="props">
          <q-chip
            size="sm"
            :color="props.row.status === 'SUCCEED' ? 'positive' : 'negative'"
            text-color="white"
          >
            {{ props.row.status }}
          </q-chip>
        </q-td>
      </template>
      <template v-slot:body-cell-duration="props">
        <q-td :props="props">
          {{ props.row.duration ? formatDuration(props.row.duration) : "" }}
        </q-td>
      </template>
      <template v-slot:body-cell-id="props">
        <q-td :props="props">
          <q-btn
            v-if="hasAction($route.name, 'remove')"
            title="remove"
            padding="xs"
            flat
            round
            color="negative"
            :icon="actionIcon('remove')"
            @click="removeRow(props.row.id, props.row.module)"
          />
        </q-td>
      </template>
    </q-table>
  </q-page>
</template>

<script setup lang="ts">
import {
  fetchAuditLog,
  removeAuditLog,
  retrieveAuditLogs
} from "@/api/logs/audit-logs";
import type { AuditLog, Filter, Pagination } from "@/types";
import { actionIcon, exportTable, formatDuration, hasAction } from "@/utils";
import type { QTable, QTableColumn, QTableProps } from "quasar";
import { Dialog, Notify } from "quasar";
import { actionTypes } from "@/constants";
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";

const { t } = useI18n();
const visible = ref<boolean>(false);

const tableRef = ref<QTable>();
const rows = ref<Array<AuditLog>>([]);
const filter = reactive<Filter<AuditLog>>({
  module: { op: "eq", value: undefined },
  action: { op: "eq", value: undefined }
});
const loading = ref<boolean>(false);

const initialValues: AuditLog = {
  id: null,
  action: "",
  targetId: null,
  module: "",
  ip: ""
};
const row = ref<AuditLog>({ ...initialValues });

const pagination = ref({
  sortBy: "",
  descending: true,
  page: 1,
  rowsPerPage: 7,
  rowsNumber: 0
});

const selected = ref([]);

const columns: QTableColumn<AuditLog>[] = [
  { name: "module", label: "module", align: "left", field: "module" },
  { name: "actions", label: "actions", align: "left", field: "action" },
  { name: "oldValue", label: "oldValue", align: "left", field: "oldValue" },
  { name: "newValue", label: "newValue", align: "center", field: "newValue" },
  { name: "ip", label: "ip", align: "center", field: "ip" },
  { name: "status", label: "status", align: "center", field: "status" },
  { name: "duration", label: "duration", align: "center", field: "duration" },
  { name: "id", label: "actions", field: "id" }
];

onMounted(() => {
  refresh();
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

  try {
    const res = await retrieveAuditLogs(params, filter);
    pagination.value.page = page;
    pagination.value.rowsPerPage = rowsPerPage;
    pagination.value.sortBy = sortBy;
    pagination.value.descending = descending;

    rows.value = res.data.content;
    pagination.value.rowsNumber = res.data.totalElements;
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

async function showRow(id: number) {
  try {
    const res = await fetchAuditLog(id);
    row.value = res.data;
  } catch {
    row.value = { ...initialValues };
  }
  visible.value = true;
}

function removeRow(id: number, module: string) {
  Dialog.create({
    title: t("action.remove"),
    message: t("tips.removeWarning", {
      module: t("page.auditLogs"),
      data: module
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
      await removeAuditLog(id);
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
