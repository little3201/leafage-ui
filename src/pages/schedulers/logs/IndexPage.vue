<template>
  <q-page padding>
    <q-dialog v-model="visible" persistent>
      <q-card>
        <q-card-section class="flex items-center q-pb-none">
          <div class="text-h6">{{ $t("page.schedulerLogs") }}</div>
          <q-space />
          <q-btn :icon="actionIcon('cancel')" flat round dense v-close-popup />
        </q-card-section>

        <q-card-section>
          <div class="row q-gutter-md">
            <p
              ><strong>{{ $t("label.name") }}</strong
              >{{ row.name }}</p
            >
            <p
              ><strong>{{ $t("label.startTime") }}</strong>
              {{
                row.startTime
                  ? date.formatDate(row.startTime, "YYYY-MM-DD HH:mm")
                  : "-"
              }}
            </p>
            <p>
              <strong>{{ $t("label.status") }}</strong>
              <q-chip
                size="sm"
                :color="shceduleStatus[row.status || '']"
                text-color="white"
              >
                <q-icon
                  :name="`sym_r_${shceduleStatusIcon[row.status || '']}`"
                  :class="[row.status === 'RUNNING' ? 'spin' : '', 'q-mr-xs']"
                />
                {{ row.status }}
              </q-chip>
            </p>
          </div>

          <div class="q-gutter-md">
            <p
              ><strong>{{ $t("label.duration") }}</strong>
              {{ row.duration ? formatDuration(row.duration) : "-" }}
            </p>
            <p
              ><strong>{{ $t("label.nextExecuteTime") }}</strong>
              {{
                row.nextExecuteTime
                  ? date.formatDate(row.nextExecuteTime, "YYYY-MM-DD HH:mm")
                  : "-"
              }}
            </p>
            <p
              ><strong>{{ $t("label.record") }}</strong>
              {{ row.record }}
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
          v-if="hasAction($route.name, 'clear')"
          title="clear"
          round
          padding="xs"
          flat
          color="negative"
          class="q-mx-sm"
          :icon="actionIcon('clear')"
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

      <template v-slot:body-cell-name="props">
        <q-td :props="props">
          <q-btn
            :title="props.row.name"
            flat
            rounded
            no-caps
            color="primary"
            @click="showRow(props.row.id)"
          >
            {{ props.row.name }}
          </q-btn>
        </q-td>
      </template>
      <template v-slot:body-cell-startTime="props">
        <q-td :props="props">
          {{
            props.row.startTime
              ? date.formatDate(props.row.startTime, "YYYY-MM-DD HH:mm")
              : "-"
          }}
        </q-td>
      </template>
      <template v-slot:body-cell-status="props">
        <q-td :props="props">
          <q-chip :color="shceduleStatus[props.row.status]" text-color="white">
            <q-icon
              :name="`sym_r_${shceduleStatusIcon[props.row.status]}`"
              :class="[props.row.status === 'RUNNING' ? 'spin' : '', 'q-mr-xs']"
              size="xs"
            />
            {{ props.row.status }}
          </q-chip>
        </q-td>
      </template>
      <template v-slot:body-cell-duration="props">
        <q-td :props="props">
          {{ props.row.duration ? formatDuration(props.row.duration) : "-" }}
        </q-td>
      </template>
      <template v-slot:body-cell-nextExecuteTime="props">
        <q-td :props="props">
          {{
            props.row.nextExecuteTime
              ? date.formatDate(props.row.nextExecuteTime, "YYYY-MM-DD HH:mm")
              : "-"
          }}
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
            @click="removeRow(props.row.id, props.row.name)"
          />
        </q-td>
      </template>
    </q-table>
  </q-page>
</template>

<script setup lang="ts">
import {
  fetchSchedulerLog,
  removeSchedulerLog,
  retrieveSchedulerLogs
} from "@/api/logs/scheduler-logs";
import { shceduleStatus, shceduleStatusIcon } from "@/constants";
import type { Filter, Pagination, SchedulerLog } from "@/types";
import { exportTable, formatDuration, actionIcon, hasAction } from "@/utils";
import type { QTable, QTableColumn, QTableProps } from "quasar";
import { date, Dialog, Notify } from "quasar";
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";

const { t } = useI18n();
const visible = ref<boolean>(false);

const tableRef = ref<QTable>();
const rows = ref<Array<SchedulerLog>>([]);
const filter = reactive<Filter<SchedulerLog>>({
  name: { op: "like", value: undefined }
});

const loading = ref<boolean>(false);

const initialValues: SchedulerLog = {
  id: null,
  name: ""
};
const row = ref<SchedulerLog>({ ...initialValues });

const pagination = ref({
  sortBy: "",
  descending: true,
  page: 1,
  rowsPerPage: 7,
  rowsNumber: 0
});

const selected = ref([]);

const columns: QTableColumn<SchedulerLog>[] = [
  { name: "name", label: "name", align: "left", field: "name" },
  {
    name: "startTime",
    label: "startTime",
    align: "center",
    field: "startTime"
  },
  { name: "status", label: "status", align: "center", field: "status" },
  { name: "duration", label: "duration", align: "center", field: "duration" },
  {
    name: "nextExecuteTime",
    label: "nextExecuteTime",
    align: "center",
    field: "nextExecuteTime"
  },
  { name: "record", label: "record", align: "center", field: "record" },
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
    const res = await retrieveSchedulerLogs(params, filter);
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
  row.value = { ...initialValues };
  try {
    const res = await fetchSchedulerLog(id);
    row.value = res.data;
  } catch {
    row.value = { ...initialValues };
  }
  visible.value = true;
}

function removeRow(id: number, name: string) {
  Dialog.create({
    title: t("action.remove"),
    message: t("tips.removeWarning", {
      module: t("page.schedulerLogs"),
      data: name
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
      await removeSchedulerLog(id);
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
