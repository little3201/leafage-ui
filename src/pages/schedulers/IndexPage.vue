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
              ><strong>{{ $t("label.lastExecuteTime") }}</strong>
              {{
                row.lastExecuteTime
                  ? date.formatDate(row.lastExecuteTime, "YYYY-MM-DD HH:mm")
                  : "-"
              }}
            </p>
            <p>
              <strong>{{ $t("label.status") }}</strong>
              <q-chip
                size="sm"
                :color="scheduleStatus[row.status || '']"
                text-color="white"
              >
                <q-icon
                  :name="`sym_r_${scheduleStatusIcon[row.status || '']}`"
                  :class="[row.status === 'RUNNING' ? 'spin' : '', 'q-mr-xs']"
                />
                {{ row.status }}
              </q-chip>
            </p>
          </div>

          <div class="q-gutter-md">
            <p
              ><strong>{{ $t("label.cronExpression") }}</strong>
              {{ row.cronExpression }}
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
              ><strong>{{ $t("label.enabled") }}</strong>
              {{ row.enabled ? $t("label.yes") : $t("label.no") }}
            </p>
          </div>
        </q-card-section>
      </q-card>
    </q-dialog>

    <q-dialog v-model="formVisible" persistent>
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
              v-model="form.cronExpression"
              :label="$t('label.cronExpression')"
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
          class="q-mx-sm"
          :disable="loading"
          :icon="actionIcon('create')"
          @click="saveRow()"
        />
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
            @click="showRow(props.row)"
          >
            {{ props.row.name }}
          </q-btn>
        </q-td>
      </template>
      <template v-slot:body-cell-lastExecuteTime="props">
        <q-td :props="props">
          {{
            props.row.lastExecuteTime
              ? date.formatDate(props.row.lastExecuteTime, "YYYY-MM-DD HH:mm")
              : "-"
          }}
        </q-td>
      </template>
      <template v-slot:body-cell-status="props">
        <q-td :props="props">
          <q-chip :color="scheduleStatus[props.row.status]" text-color="white">
            <q-icon
              :name="`sym_r_${scheduleStatusIcon[props.row.status]}`"
              :class="[props.row.status === 'RUNNING' ? 'spin' : '', 'q-mr-xs']"
              size="xs"
            />
            {{ props.row.status }}
          </q-chip>
        </q-td>
      </template>
      <template v-slot:body-cell-cronExpression="props">
        <q-td :props="props">
          {{ props.row.cronExpression }}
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
      <template v-slot:body-cell-enabled="props">
        <q-td :props="props">
          <q-badge
            :color="props.row.enabled ? 'positive' : 'negative'"
            rounded
            class="q-mr-xs"
          />
          {{ props.row.enabled ? $t("label.yes") : $t("label.no") }}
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
            @click="removeRow(props.row.id, props.row.name)"
            class="q-mx-sm"
          />
          <q-btn
            v-if="props.row.enabled && hasAction($route.name, 'disable')"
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
        </q-td>
      </template>
    </q-table>
  </q-page>
</template>

<script setup lang="ts">
import {
  createScheduler,
  modifyScheduler,
  enableScheduler,
  disableScheduler,
  removeScheduler,
  retrieveSchedulers
} from "@/api/scheduler";
import { scheduleStatus, scheduleStatusIcon } from "@/constants";
import type { Filter, Pagination, Scheduler } from "@/types";
import { exportTable, actionIcon, hasAction } from "@/utils";
import type { QTable, QTableColumn, QTableProps } from "quasar";
import { date, Dialog, Notify } from "quasar";
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";

const { t } = useI18n();
const visible = ref<boolean>(false);
const formVisible = ref<boolean>(false);

const tableRef = ref<QTable>();
const rows = ref<Array<Scheduler>>([]);
const filter = reactive<Filter<Scheduler>>({
  name: { op: "like", value: undefined }
});

const loading = ref<boolean>(false);

const initialValues: Scheduler = {
  id: null,
  name: "",
  cronExpression: ""
};
const row = ref<Scheduler>({ ...initialValues });
const form = ref<Scheduler>({ ...initialValues });

const pagination = ref({
  sortBy: "",
  descending: true,
  page: 1,
  rowsPerPage: 7,
  rowsNumber: 0
});

const selected = ref([]);

const columns: QTableColumn<Scheduler>[] = [
  { name: "name", label: "name", align: "left", field: "name" },
  {
    name: "lastExecuteTime",
    label: "lastExecuteTime",
    align: "center",
    field: "lastExecuteTime"
  },
  { name: "status", label: "status", align: "center", field: "status" },
  {
    name: "cronExpression",
    label: "cronExpression",
    align: "center",
    field: "cronExpression"
  },
  {
    name: "nextExecuteTime",
    label: "nextExecuteTime",
    align: "center",
    field: "nextExecuteTime"
  },
  { name: "enabled", label: "enabled", align: "center", field: "enabled" },
  { name: "id", label: "actions", align: "center", field: "id" }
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
    const res = await retrieveSchedulers(params, filter);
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

function saveRow(data?: Scheduler) {
  form.value = data ? { ...data } : { ...initialValues };

  formVisible.value = true;
}

async function onSubmit() {
  try {
    if (form.value.id) {
      await modifyScheduler(form.value.id, form.value);
    } else {
      await createScheduler(form.value);
    }
    formVisible.value = false;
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

async function showRow(data: Scheduler) {
  row.value = data ? { ...data } : { ...initialValues };

  visible.value = true;
}

async function enableRow(id: number) {
  try {
    await enableScheduler(id);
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
    await disableScheduler(id);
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
      await removeScheduler(id);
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
